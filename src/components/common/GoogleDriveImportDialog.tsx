import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { integrationApi, extractErrorMessage } from '@/lib/api';
import type { RemoteFileItem } from '@/types';
import { formatBytes } from '@/lib/formatters';
import { GoogleDriveIcon } from './GoogleDriveIcon';
import {
  Folder,
  File,
  FileText,
  Image,
  FileCode,
  FileArchive,
  FileVideo,
  FileAudio,
  Search,
  ChevronRight,
  ChevronLeft,
  Loader2,
  RefreshCw,
  Check,
  Download,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

interface RemoteBreadcrumb {
  id: string | null;
  name: string;
}

interface GoogleDriveImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetFolderId?: string | null;
  targetFolderName?: string;
  onImportComplete?: () => void;
}

export const GoogleDriveImportDialog: React.FC<GoogleDriveImportDialogProps> = ({
  open,
  onOpenChange,
  targetFolderId = null,
  targetFolderName = 'Drive Root',
  onImportComplete,
}) => {
  // Connection state
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isConnectionExpired, setIsConnectionExpired] = useState(false);
  const [isOrgDisabled, setIsOrgDisabled] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // Remote navigation state
  const [remotePath, setRemotePath] = useState<RemoteBreadcrumb[]>([
    { id: null, name: 'My Drive' },
  ]);
  const currentRemoteFolderId = remotePath[remotePath.length - 1]?.id || undefined;

  // Remote items state
  const [items, setItems] = useState<RemoteFileItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  // Selection & Import state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importingIds, setImportingIds] = useState<Set<string>>(new Set());
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [isBatchImporting, setIsBatchImporting] = useState(false);

  const pollIntervalRef = useRef<number | null>(null);

  // Clear polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        window.clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Fetch remote items from Google Drive
  const fetchRemoteFiles = useCallback(
    async (folderId?: string) => {
      setIsLoadingItems(true);
      try {
        const data = await integrationApi.getRemoteFiles('google', folderId);
        setItems(data.items || []);
        setIsConnected(true);
        setIsConnectionExpired(false);
        setIsOrgDisabled(false);
        setConnectionError(null);
      } catch (err: any) {
        const errMsg = extractErrorMessage(err);
        const status = err?.response?.status || err?.status;

        const isOrgBlocked =
          status === 403 ||
          errMsg.toLowerCase().includes('disabled for your organization');

        const isExpired =
          status === 401 ||
          errMsg.toLowerCase().includes('expired') ||
          errMsg.toLowerCase().includes('revoked') ||
          errMsg.toLowerCase().includes('reconnect');

        const isNotConnected =
          status === 400 ||
          status === 404 ||
          errMsg.toLowerCase().includes('not connected');

        if (isOrgBlocked) {
          setIsConnected(false);
          setIsOrgDisabled(true);
          setIsConnectionExpired(false);
          setConnectionError(
            errMsg ||
              'Google Drive integration is disabled for your organization. Contact your administrator.'
          );
        } else if (isExpired) {
          setIsConnected(false);
          setIsOrgDisabled(false);
          setIsConnectionExpired(true);
          setConnectionError(
            errMsg ||
              'Google Drive connection has expired or been revoked. Please reconnect your account.'
          );
        } else if (isNotConnected) {
          setIsConnected(false);
          setIsOrgDisabled(false);
          setIsConnectionExpired(false);
          setConnectionError(null);
        } else {
          toast.error(errMsg);
        }
      } finally {
        setIsLoadingItems(false);
        setIsCheckingConnection(false);
      }
    },
    []
  );

  // Initial check when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedIds(new Set());
      setFilterQuery('');
      setIsCheckingConnection(true);
      fetchRemoteFiles(currentRemoteFolderId);
    } else {
      // Clear interval when closed
      if (pollIntervalRef.current) {
        window.clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      setIsAuthorizing(false);
    }
  }, [open, currentRemoteFolderId, fetchRemoteFiles]);

  // Handle starting Google OAuth
  const handleConnectGoogleDrive = async () => {
    setIsAuthorizing(true);
    try {
      const { authUrl } = await integrationApi.getAuthUrl('google');
      if (!authUrl) {
        throw new Error('No authorization URL returned from server');
      }

      // Open OAuth popup
      const width = 540;
      const height = 660;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        authUrl,
        'google-drive-oauth',
        `width=${width},height=${height},left=${left},top=${top},status=no,menubar=no,toolbar=no`
      );

      if (!popup) {
        toast.error('Popup was blocked by your browser. Please allow popups for this site.');
        setIsAuthorizing(false);
        return;
      }

      // Poll every 1.5 seconds to detect successful callback
      if (pollIntervalRef.current) {
        window.clearInterval(pollIntervalRef.current);
      }

      let attempts = 0;
      pollIntervalRef.current = window.setInterval(async () => {
        attempts++;

        try {
          const res = await integrationApi.getRemoteFiles('google', currentRemoteFolderId);
          if (res && Array.isArray(res.items)) {
            // Success! Google Drive is connected
            if (pollIntervalRef.current) {
              window.clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            try {
              popup.close();
            } catch {
              // popup might already be closed
            }
            setIsAuthorizing(false);
            setIsConnected(true);
            setIsConnectionExpired(false);
            setConnectionError(null);
            setItems(res.items);
            toast.success('Google Drive connected successfully!');
            return;
          }
        } catch {
          // Still waiting for auth completion
        }

        if (popup.closed) {
          if (pollIntervalRef.current) {
            window.clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          setIsAuthorizing(false);
          // Check one last time
          fetchRemoteFiles(currentRemoteFolderId);
        }

        // Timeout after 90 seconds
        if (attempts > 60) {
          if (pollIntervalRef.current) {
            window.clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          setIsAuthorizing(false);
        }
      }, 1500);
    } catch (err) {
      setIsAuthorizing(false);
      toast.error(extractErrorMessage(err));
    }
  };

  // Navigate into remote folder
  const handleOpenRemoteFolder = (folder: RemoteFileItem) => {
    setSelectedIds(new Set());
    setFilterQuery('');
    setRemotePath((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  // Navigate breadcrumb
  const handleNavigateBreadcrumb = (index: number) => {
    setSelectedIds(new Set());
    setFilterQuery('');
    setRemotePath((prev) => prev.slice(0, index + 1));
  };

  // Step back one folder
  const handleStepBack = () => {
    if (remotePath.length > 1) {
      setSelectedIds(new Set());
      setFilterQuery('');
      setRemotePath((prev) => prev.slice(0, prev.length - 1));
    }
  };

  // Toggle item selection
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Select / Deselect all visible
  const visibleItems = items.filter((item) =>
    item.name.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const toggleSelectAll = () => {
    if (selectedIds.size === visibleItems.length && visibleItems.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleItems.map((i) => i.id)));
    }
  };

  // Import a single item
  const handleImportSingle = async (item: RemoteFileItem) => {
    setImportingIds((prev) => new Set(prev).add(item.id));
    try {
      await integrationApi.startImport({
        remoteItemId: item.id,
        targetFolderId,
      });

      setImportedIds((prev) => new Set(prev).add(item.id));
      toast.success(
        `Import started for "${item.name}". Files will appear in Searchy shortly.`
      );
      onImportComplete?.();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setImportingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  // Import all selected items
  const handleImportSelected = async () => {
    if (selectedIds.size === 0) return;

    setIsBatchImporting(true);
    const selectedList = items.filter((i) => selectedIds.has(i.id));
    let successCount = 0;

    for (const item of selectedList) {
      setImportingIds((prev) => new Set(prev).add(item.id));
      try {
        await integrationApi.startImport({
          remoteItemId: item.id,
          targetFolderId,
        });
        setImportedIds((prev) => new Set(prev).add(item.id));
        successCount++;
      } catch (err) {
        toast.error(`Failed to schedule import for ${item.name}: ${extractErrorMessage(err)}`);
      } finally {
        setImportingIds((prev) => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }
    }

    setIsBatchImporting(false);
    setSelectedIds(new Set());
    if (successCount > 0) {
      toast.success(
        `Scheduled import for ${successCount} item(s) from Google Drive.`
      );
      onImportComplete?.();
    }
  };

  // Helper icon for mimeTypes
  const getItemIcon = (item: RemoteFileItem) => {
    if (item.isFolder) {
      return <Folder className="h-4 w-4 text-amber-500 fill-amber-500/20" />;
    }
    const mime = item.mimeType.toLowerCase();
    const name = item.name.toLowerCase();

    if (mime.startsWith('image/')) return <Image className="h-4 w-4 text-blue-500" />;
    if (mime.startsWith('video/')) return <FileVideo className="h-4 w-4 text-purple-500" />;
    if (mime.startsWith('audio/')) return <FileAudio className="h-4 w-4 text-pink-500" />;
    if (mime.includes('pdf')) return <FileText className="h-4 w-4 text-red-500" />;
    if (mime.includes('spreadsheet') || mime.includes('sheet') || name.endsWith('.xlsx') || name.endsWith('.csv')) {
      return <FileText className="h-4 w-4 text-emerald-500" />;
    }
    if (mime.includes('presentation') || name.endsWith('.pptx')) {
      return <FileText className="h-4 w-4 text-orange-500" />;
    }
    if (mime.includes('document') || name.endsWith('.docx')) {
      return <FileText className="h-4 w-4 text-blue-600" />;
    }
    if (mime.includes('zip') || mime.includes('tar') || mime.includes('rar') || mime.includes('gz')) {
      return <FileArchive className="h-4 w-4 text-yellow-500" />;
    }
    if (
      name.endsWith('.js') ||
      name.endsWith('.ts') ||
      name.endsWith('.json') ||
      name.endsWith('.html') ||
      name.endsWith('.py')
    ) {
      return <FileCode className="h-4 w-4 text-emerald-600" />;
    }
    return <File className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] sm:max-h-[72vh] flex flex-col p-0 sm:p-0 overflow-hidden sm:rounded-2xl">
        {/* Header */}
        <DialogHeader className="px-5 pt-4 pb-3 border-b">
          <div className="flex items-center gap-2.5">
            <GoogleDriveIcon className="h-5 w-5" />
            <DialogTitle className="text-base font-semibold">
              Google Drive Import
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Browse and import files or folders directly into{' '}
            <span className="font-semibold text-foreground">
              {targetFolderName}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        {/* Dialog Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {isCheckingConnection ? (
            <div className="space-y-3 py-2">
              <div className="flex items-center justify-between border-b pb-2">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-6 w-6 rounded" />
              </div>
              <Skeleton className="h-8 w-full rounded-lg" />
              <div className="divide-y border rounded-lg overflow-hidden bg-card text-xs">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex items-center justify-between px-3 py-2.5">
                    <div className="flex items-center gap-2.5 flex-1 pr-2">
                      <Skeleton className="h-3.5 w-3.5 rounded shrink-0" />
                      <Skeleton className="h-4 w-4 rounded shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-3.5 w-36 rounded" />
                        <Skeleton className="h-2.5 w-14 rounded" />
                      </div>
                    </div>
                    <Skeleton className="h-7 w-16 rounded shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ) : !isConnected ? (
            /* Not Connected / Expired State */
            <div className="py-10 flex flex-col items-center text-center max-w-md mx-auto space-y-4">
              <div className="p-4 rounded-2xl bg-muted/50 border border-muted-foreground/10 flex items-center justify-center">
                <GoogleDriveIcon className="h-10 w-10" />
              </div>

              {isOrgDisabled ? (
                <div className="space-y-3 w-full">
                  <div className="flex items-start gap-2.5 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs text-left">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
                    <div>
                      <p className="font-semibold text-foreground">Google Drive Integration Disabled</p>
                      <p className="mt-0.5 text-muted-foreground">
                        {connectionError ||
                          'Google Drive integration is disabled for your organization. Contact your administrator.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Access Disabled
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Your organization administrator has disabled Google Drive file imports. Please request access from your organization administrator.
                    </p>
                  </div>
                </div>
              ) : isConnectionExpired ? (
                <div className="space-y-3 w-full">
                  <div className="flex items-start gap-2.5 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs text-left">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                    <div>
                      <p className="font-semibold">Connection Expired or Revoked</p>
                      <p className="mt-0.5 text-muted-foreground">
                        {connectionError ||
                          'Your Google Drive access has expired or was revoked. Please reconnect your account.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Reconnect Google Drive
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Re-authorize Searchy to regain access to your Google Drive documents, PDFs, images, and folders.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    Connect your Google Drive
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Connect your account to browse and import your Google Drive
                    documents, PDFs, images, and folders directly into Searchy.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <Button
                  onClick={handleConnectGoogleDrive}
                  disabled={isAuthorizing || isOrgDisabled}
                  size="sm"
                  className="gap-2 text-xs"
                >
                  {isAuthorizing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Connecting...
                    </>
                  ) : isOrgDisabled ? (
                    <>
                      <GoogleDriveIcon className="h-3.5 w-3.5 opacity-50" />
                      Disabled by Admin
                    </>
                  ) : (
                    <>
                      <GoogleDriveIcon className="h-3.5 w-3.5" />
                      {isConnectionExpired ? 'Reconnect Google Drive' : 'Connect Google Drive'}
                    </>
                  )}
                </Button>

                {isAuthorizing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchRemoteFiles(currentRemoteFolderId)}
                    className="text-xs gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Check Status
                  </Button>
                )}
              </div>

              <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1 mt-2">
                <ExternalLink className="h-3 w-3 shrink-0" />
                Requests read-only access to browse and import selected items.
              </p>
            </div>
          ) : (
            /* Connected & Browsing State */
            <div className="space-y-3">
              {/* Controls Bar: Breadcrumbs + Step Back + Refresh */}
              <div className="flex items-center justify-between gap-2 border-b pb-2.5">
                <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto text-xs py-0.5">
                  {remotePath.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleStepBack}
                      className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
                      title="Back to previous folder"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {remotePath.map((crumb, idx) => {
                    const isLast = idx === remotePath.length - 1;
                    return (
                      <React.Fragment key={crumb.id || 'root'}>
                        <button
                          onClick={() => handleNavigateBreadcrumb(idx)}
                          disabled={isLast}
                          className={`font-medium transition-colors hover:text-foreground truncate max-w-[140px] ${
                            isLast
                              ? 'text-foreground font-semibold cursor-default'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {crumb.name}
                        </button>
                        {!isLast && (
                          <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => fetchRemoteFiles(currentRemoteFolderId)}
                  disabled={isLoadingItems}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0"
                  title="Refresh Google Drive files"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      isLoadingItems ? 'animate-spin' : ''
                    }`}
                  />
                </Button>
              </div>

              {/* Search Filter & Selection bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    type="text"
                    placeholder="Filter Google Drive items..."
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>

                {visibleItems.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleSelectAll}
                    className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
                  >
                    {selectedIds.size === visibleItems.length
                      ? 'Deselect All'
                      : 'Select All'}
                  </Button>
                )}
              </div>

              {/* Items List */}
              {isLoadingItems ? (
                <div className="divide-y border rounded-lg overflow-hidden bg-card text-xs">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 flex-1 pr-2">
                        <Skeleton className="h-3.5 w-3.5 rounded shrink-0" />
                        <Skeleton className="h-4 w-4 rounded shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <Skeleton className="h-3.5 w-40 rounded" />
                          <Skeleton className="h-2.5 w-16 rounded" />
                        </div>
                      </div>
                      <Skeleton className="h-7 w-16 rounded shrink-0" />
                    </div>
                  ))}
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="py-12 text-center border border-dashed rounded-lg space-y-1">
                  <p className="text-xs font-medium text-foreground">
                    {filterQuery ? 'No matching items found' : 'This folder is empty'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {filterQuery
                      ? 'Try adjusting your search query.'
                      : 'Upload or add files to this Google Drive folder to import them.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y border rounded-lg overflow-y-auto max-h-[38vh] bg-card text-xs">
                  {visibleItems.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    const isImporting = importingIds.has(item.id);
                    const isImported = importedIds.has(item.id);

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between px-3 py-2.5 hover:bg-muted/40 transition-colors ${
                          isSelected ? 'bg-muted/20' : ''
                        }`}
                      >
                        {/* Left: Checkbox + Icon + Name */}
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(item.id)}
                            className="h-3.5 w-3.5 rounded border-muted-foreground/30 accent-primary cursor-pointer shrink-0"
                          />

                          <div className="shrink-0">{getItemIcon(item)}</div>

                          <div className="min-w-0 flex-1">
                            {item.isFolder ? (
                              <button
                                onClick={() => handleOpenRemoteFolder(item)}
                                className="font-medium text-foreground hover:underline truncate block text-left w-full"
                                title={item.name}
                              >
                                {item.name}
                              </button>
                            ) : (
                              <span
                                className="font-medium text-foreground truncate block"
                                title={item.name}
                              >
                                {item.name}
                              </span>
                            )}
                            <span className="text-[10px] text-muted-foreground block">
                              {item.isFolder
                                ? 'Folder'
                                : item.size
                                ? formatBytes(item.size)
                                : 'File'}
                            </span>
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isImported ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <Check className="h-3 w-3" /> Queued
                            </span>
                          ) : isImporting ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] text-muted-foreground">
                              <Loader2 className="h-3 w-3 animate-spin" /> Starting...
                            </span>
                          ) : (
                            <>
                              {item.isFolder && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenRemoteFolder(item)}
                                  className="h-7 px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                                >
                                  Open <ChevronRight className="h-3 w-3" />
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleImportSingle(item)}
                                className="h-7 px-2.5 text-[11px] gap-1"
                                title={`Import ${item.name}`}
                              >
                                <Download className="h-3 w-3" />
                                {item.isFolder ? 'Import Folder' : 'Import'}
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t bg-muted/10 flex items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isConnected ? 'bg-emerald-500' : 'bg-muted-foreground/50'
              }`}
            />
            <span className="text-[11px] text-muted-foreground truncate">
              {isConnected ? 'Google Drive Connected' : 'Not Connected'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs h-8"
            >
              Close
            </Button>

            {isConnected && selectedIds.size > 0 && (
              <Button
                size="sm"
                onClick={handleImportSelected}
                disabled={isBatchImporting}
                className="text-xs h-8 gap-1.5"
              >
                {isBatchImporting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> <span className="hidden xs:inline">Importing...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Import ({selectedIds.size})</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
