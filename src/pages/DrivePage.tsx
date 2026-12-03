import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { folderApi, fileApi, extractErrorMessage } from '@/lib/api';
import type { FolderItem, FileItem } from '@/types';
import { formatBytes, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import { FilePreviewDialog } from '@/components/common/FilePreviewDialog';
import { GoogleDriveImportDialog } from '@/components/common/GoogleDriveImportDialog';
import { GoogleDriveIcon } from '@/components/common/GoogleDriveIcon';
import {
  Folder,
  File,
  FileText,
  Image,
  FileCode,
  FileArchive,
  FileVideo,
  FileAudio,
  Upload,
  FolderPlus,
  Search,
  MoreVertical,
  Download,
  Trash2,
  Edit2,
  ChevronRight,
  Command,
  Loader2,
  Eye,
  CornerDownLeft,
} from 'lucide-react';
import { toast } from 'sonner';

interface BreadcrumbItem {
  id: string | null;
  name: string;
}

type DeleteTarget =
  | { type: 'file'; item: FileItem }
  | { type: 'folder'; item: FolderItem }
  | null;

export const DrivePage: React.FC = () => {
  const { isGoogleDriveEnabled } = useAuth();

  // Navigation & Location
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: null, name: 'Drive' },
  ]);

  // Content state
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FileItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [renameTarget, setRenameTarget] = useState<FolderItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Preview state
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Cloud Integrations modal state
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);

  // Delete Confirm state
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Uploading state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch current folder contents or root
  const fetchCurrentContents = useCallback(async () => {
    setIsLoading(true);
    try {
      if (currentFolderId === null) {
        const [rootFolders, rootFiles] = await Promise.all([
          folderApi.getRootFolders(),
          fileApi.getRootFiles(),
        ]);
        setFolders(rootFolders || []);
        setFiles(rootFiles || []);
      } else {
        const contents = await folderApi.getFolderContents(currentFolderId);
        setFolders(contents.subFolder || []);
        setFiles(contents.files || []);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [currentFolderId]);

  useEffect(() => {
    fetchCurrentContents();
  }, [fetchCurrentContents]);

  // Refresh Drive contents when AI chat creates files
  useEffect(() => {
    const handleFilesUpdated = () => {
      fetchCurrentContents();
    };
    window.addEventListener('searchy:files-updated', handleFilesUpdated);
    return () => window.removeEventListener('searchy:files-updated', handleFilesUpdated);
  }, [fetchCurrentContents]);

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Search execution
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const data = await fileApi.searchFiles(searchQuery.trim());
        setSearchResults(data.files || []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Navigate into folder
  const handleOpenFolder = (folder: FolderItem) => {
    setCurrentFolderId(folder.id);
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  // Navigate breadcrumb
  const handleNavigateBreadcrumb = (index: number) => {
    const target = breadcrumbs[index];
    setCurrentFolderId(target.id);
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };

  // Upload handler
  const handleUploadFiles = async (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;
    setIsUploading(true);
    setUploadPercent(0);

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        await fileApi.uploadFile(
          file,
          currentFolderId || undefined,
          (percent) => setUploadPercent(percent)
        );
        toast.success(`Uploaded ${file.name}`);
      }
      await fetchCurrentContents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsUploading(false);
      setUploadPercent(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  // Create Folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setIsCreatingFolder(true);
    try {
      const created = await folderApi.createFolder({
        name: newFolderName.trim(),
        parentId: currentFolderId || undefined,
      });
      toast.success(`Created folder "${created.name}"`);
      setFolders((prev) => [...prev, created]);
      setShowNewFolderModal(false);
      setNewFolderName('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsCreatingFolder(false);
    }
  };

  // Rename Folder
  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    setIsRenaming(true);
    try {
      const updated = await folderApi.updateFolder(renameTarget.id, {
        name: renameValue.trim(),
      });
      toast.success('Folder renamed');
      setFolders((prev) =>
        prev.map((f) => (f.id === updated.id ? updated : f))
      );
      setRenameTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsRenaming(false);
    }
  };

  // Open Preview
  const handleOpenFilePreview = (file: FileItem) => {
    setPreviewFile(file);
    setIsPreviewOpen(true);
  };

  // Confirm Delete Action
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'file') {
        const file = deleteTarget.item;
        const res = await fileApi.deleteFile(file.id);
        toast.success(res.message || 'File moved to trash');
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
        setSearchResults((prev) => prev.filter((f) => f.id !== file.id));
        if (previewFile?.id === file.id) {
          setIsPreviewOpen(false);
          setPreviewFile(null);
        }
      } else {
        const folder = deleteTarget.item;
        const res = await folderApi.deleteFolder(folder.id);
        toast.success(res.message || 'Folder moved to trash');
        setFolders((prev) => prev.filter((f) => f.id !== folder.id));
      }
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  // Download File
  const handleDownloadFile = async (file: FileItem) => {
    try {
      const { downloadUrl } = await fileApi.getDownloadUrl(file.id);
      window.open(downloadUrl, '_blank');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const getFileIcon = (mimeType: string, name: string) => {
    const lowerName = name.toLowerCase();
    if (mimeType.startsWith('image/')) return <Image className="h-4 w-4 text-muted-foreground" />;
    if (mimeType.startsWith('video/')) return <FileVideo className="h-4 w-4 text-muted-foreground" />;
    if (mimeType.startsWith('audio/')) return <FileAudio className="h-4 w-4 text-muted-foreground" />;
    if (mimeType.includes('pdf')) return <FileText className="h-4 w-4 text-muted-foreground" />;
    if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('gz'))
      return <FileArchive className="h-4 w-4 text-muted-foreground" />;
    if (
      lowerName.endsWith('.ts') ||
      lowerName.endsWith('.js') ||
      lowerName.endsWith('.json') ||
      lowerName.endsWith('.py') ||
      lowerName.endsWith('.html') ||
      lowerName.endsWith('.css')
    ) {
      return <FileCode className="h-4 w-4 text-muted-foreground" />;
    }
    return <File className="h-4 w-4 text-muted-foreground" />;
  };

  const isSearchActive = searchQuery.trim().length > 0;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full max-w-4xl mx-auto space-y-6 pt-2 transition-colors ${
        isDragging ? 'outline-2 outline-dashed outline-primary rounded-xl bg-muted/20' : ''
      }`}
    >
      {/* Hidden file input for uploading */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => handleUploadFiles(e.target.files)}
        className="hidden"
      />

      {/* Search Input Bar */}
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search files across your drive... (⌘K)"
          className="pl-8 pr-16 shadow-none"
        />
        <div className="absolute right-2 top-1.5 flex items-center gap-1.5">
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-[11px] text-muted-foreground hover:text-foreground mr-1"
            >
              Clear
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[9px] font-mono text-muted-foreground bg-muted/30">
            <Command className="h-2 w-2" /> K
          </kbd>
        </div>
      </div>

      {/* If Searching: show Search Results View */}
      {isSearchActive ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Search results for "<span className="text-foreground font-medium">{searchQuery}</span>"
            </span>
            <span>{searchResults.length} files found</span>
          </div>

          {isSearching ? (
            <div className="divide-y border rounded-lg bg-card overflow-hidden">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 text-xs">
                  <div className="flex items-center gap-2.5 flex-1">
                    <Skeleton className="h-4 w-4 rounded shrink-0" />
                    <Skeleton className="h-3.5 w-44 rounded" />
                    <Skeleton className="h-3 w-12 rounded shrink-0" />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Skeleton className="h-7 w-7 rounded" />
                    <Skeleton className="h-7 w-7 rounded" />
                    <Skeleton className="h-7 w-7 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <p className="text-xs text-muted-foreground">No files matching your search query.</p>
            </div>
          ) : (
            <div className="divide-y border rounded-lg bg-card overflow-hidden">
              {searchResults.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 text-xs hover:bg-muted/30 transition-colors"
                >
                  <button
                    onClick={() => handleOpenFilePreview(file)}
                    className="flex items-center gap-2 min-w-0 text-left flex-1 hover:opacity-80 pr-2"
                  >
                    {getFileIcon(file.mimeType, file.name)}
                    <span className="font-medium text-foreground truncate min-w-0 flex-1">
                      {file.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {formatBytes(file.size)}
                    </span>
                  </button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenFilePreview(file)}
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title="Preview file"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDownloadFile(file)}
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title="Download file"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget({ type: 'file', item: file })}
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      title="Move to trash"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Regular Drive View */
        <div className="space-y-5">
          {/* Action Bar & Breadcrumbs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Breadcrumb Trail */}
            <div className="flex items-center gap-1 text-xs text-muted-foreground overflow-x-auto py-1">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={crumb.id || 'root'}>
                    <button
                      onClick={() => handleNavigateBreadcrumb(idx)}
                      disabled={isLast}
                      className={`font-medium transition-colors hover:text-foreground ${
                        isLast ? 'text-foreground font-semibold cursor-default' : ''
                      }`}
                    >
                      {crumb.name}
                    </button>
                    {!isLast && (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap">
              {isGoogleDriveEnabled && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowGoogleDriveModal(true)}
                  className="text-xs h-8 gap-1.5 flex-1 sm:flex-initial"
                  title="Import files or folders from Google Drive"
                >
                  <GoogleDriveIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Google Drive</span>
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNewFolderModal(true)}
                className="text-xs h-8 gap-1.5 flex-1 sm:flex-initial"
              >
                <FolderPlus className="h-3.5 w-3.5 shrink-0" />
                <span>New Folder</span>
              </Button>

              <Button
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="text-xs h-8 gap-1.5 flex-1 sm:flex-initial"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                    <span>{uploadPercent !== null ? `${uploadPercent}%` : 'Uploading...'}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 shrink-0" />
                    <span>Upload File</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-6">
              {/* Folders skeleton */}
              <div className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                      <div className="flex items-center gap-2.5 flex-1">
                        <Skeleton className="h-4 w-4 rounded shrink-0" />
                        <Skeleton className="h-3.5 w-28 rounded" />
                      </div>
                      <Skeleton className="h-6 w-6 rounded shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Files skeleton */}
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <div className="divide-y border rounded-lg bg-card overflow-hidden">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 text-xs">
                      <div className="flex items-center gap-2.5 flex-1">
                        <Skeleton className="h-4 w-4 rounded shrink-0" />
                        <Skeleton className="h-3.5 w-44 rounded" />
                        <Skeleton className="h-3 w-14 rounded shrink-0" />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Skeleton className="h-7 w-7 rounded" />
                        <Skeleton className="h-7 w-7 rounded" />
                        <Skeleton className="h-7 w-7 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : folders.length === 0 && files.length === 0 ? (
            /* Empty Directory state */
            <div className="rounded-lg border border-dashed py-14 px-4 text-center">
              <Upload className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">This folder is empty</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                {isGoogleDriveEnabled
                  ? 'Drop files here, upload from your device, or import from Google Drive'
                  : 'Drop files here or upload from your device'}
              </p>
              <div className="flex items-center justify-center gap-2">
                <Button
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs h-8 gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload File
                </Button>
                {isGoogleDriveEnabled && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowGoogleDriveModal(true)}
                    className="text-xs h-8 gap-1.5"
                  >
                    <GoogleDriveIcon className="h-3.5 w-3.5" /> Google Drive
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Folders Section */}
              {folders.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Folders ({folders.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {folders.map((folder) => (
                      <div
                        key={folder.id}
                        className="group flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/30 transition-all text-xs"
                      >
                        <button
                          onClick={() => handleOpenFolder(folder)}
                          className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                        >
                          <Folder className="h-4 w-4 text-muted-foreground shrink-0 group-hover:text-foreground transition-colors" />
                          <span className="font-medium text-foreground truncate">
                            {folder.name}
                          </span>
                        </button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground opacity-60 group-hover:opacity-100"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-32">
                            <DropdownMenuItem
                              onClick={() => {
                                setRenameTarget(folder);
                                setRenameValue(folder.name);
                              }}
                              className="text-xs gap-2"
                            >
                              <Edit2 className="h-3 w-3" /> Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget({ type: 'folder', item: folder })}
                              className="text-xs gap-2 text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" /> Move to Trash
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Files Section */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Files ({files.length})
                  </h3>
                  <div className="divide-y border rounded-lg bg-card overflow-hidden">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="group flex items-center justify-between p-3 text-xs hover:bg-muted/30 transition-colors"
                      >
                        <button
                          onClick={() => handleOpenFilePreview(file)}
                          className="flex items-center gap-2 min-w-0 text-left flex-1 hover:opacity-80 pr-2"
                        >
                          {getFileIcon(file.mimeType, file.name)}
                          <span className="font-medium text-foreground truncate min-w-0 flex-1">
                            {file.name}
                          </span>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {formatBytes(file.size)}
                          </span>
                          <span className="text-[11px] text-muted-foreground hidden sm:inline shrink-0">
                            {formatDate(file.updatedAt)}
                          </span>
                        </button>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenFilePreview(file)}
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            title="Preview file"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDownloadFile(file)}
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            title="Download file"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget({ type: 'file', item: file })}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            title="Move to trash"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* File Preview Dialog */}
      <FilePreviewDialog
        file={previewFile}
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        onDeleteRequest={(file) => setDeleteTarget({ type: 'file', item: file })}
      />

      {/* Reusable Confirm Delete Dialog */}
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={
          deleteTarget?.type === 'folder'
            ? 'Move Folder to Trash'
            : 'Move File to Trash'
        }
        itemName={deleteTarget?.item.name}
        description={
          deleteTarget?.type === 'folder'
            ? `Are you sure you want to move folder "${deleteTarget.item.name}" and all of its files to trash?`
            : undefined
        }
        confirmText="Move to Trash"
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      {/* Create Folder Modal */}
      <Dialog open={showNewFolderModal} onOpenChange={setShowNewFolderModal}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">New Folder</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateFolder} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="folder-name" className="text-xs">
                Folder Name
              </Label>
              <Input
                id="folder-name"
                type="text"
                placeholder="Documents"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
                required
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowNewFolderModal(false)}
                className="text-xs w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreatingFolder || !newFolderName.trim()}
                className="text-xs gap-1.5 w-full sm:w-auto"
              >
                {isCreatingFolder ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <span>Create</span>
                    <CornerDownLeft className="h-3 w-3 opacity-70" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Folder Modal */}
      <Dialog open={!!renameTarget} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Rename Folder</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRenameFolder} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="rename-folder" className="text-xs">
                New Name
              </Label>
              <Input
                id="rename-folder"
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                required
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRenameTarget(null)}
                className="text-xs w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isRenaming || !renameValue.trim()}
                className="text-xs gap-1.5 w-full sm:w-auto"
              >
                {isRenaming ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <span>Save</span>
                    <CornerDownLeft className="h-3 w-3 opacity-70" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Google Drive Import Dialog */}
      {isGoogleDriveEnabled && (
        <GoogleDriveImportDialog
          open={showGoogleDriveModal}
          onOpenChange={setShowGoogleDriveModal}
          targetFolderId={currentFolderId}
          targetFolderName={breadcrumbs[breadcrumbs.length - 1]?.name || 'Drive Root'}
          onImportComplete={fetchCurrentContents}
        />
      )}
    </div>
  );
};
