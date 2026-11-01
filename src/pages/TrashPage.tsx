import React, { useState, useEffect, useCallback } from 'react';
import { trashApi, extractErrorMessage } from '@/lib/api';
import type { FolderItem, FileItem } from '@/types';
import { formatBytes, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import { ConfirmRestoreDialog } from '@/components/common/ConfirmRestoreDialog';
import { Link } from '@tanstack/react-router';
import {
  Trash2,
  RotateCcw,
  Folder,
  FileText,
  ChevronLeft,
} from 'lucide-react';
import { toast } from 'sonner';

export const TrashPage: React.FC = () => {
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEmptying, setIsEmptying] = useState(false);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<{ id: string; name: string; type: 'file' | 'folder' } | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const fetchTrash = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await trashApi.getTrash();
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setIsRestoring(true);
    try {
      const res = await trashApi.restoreItem({ id: restoreTarget.id, type: restoreTarget.type });
      toast.success(res.message || 'Item restored');
      if (restoreTarget.type === 'folder') {
        setFolders((prev) => prev.filter((f) => f.id !== restoreTarget.id));
      } else {
        setFiles((prev) => prev.filter((f) => f.id !== restoreTarget.id));
      }
      setRestoreTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsRestoring(false);
    }
  };

  const handleEmptyTrash = async () => {
    setIsEmptying(true);
    try {
      const res = await trashApi.emptyTrash();
      toast.success(res.message || 'Trash emptied');
      setFolders([]);
      setFiles([]);
      setShowEmptyConfirm(false);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsEmptying(false);
    }
  };

  const totalItems = folders.length + files.length;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 pt-2">
      {/* Back link */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 -ml-1" /> Back to Drive
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Trash2 className="h-5 w-5" /> Trash
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Items in trash are automatically purged after 30 days.
          </p>
        </div>

        {totalItems > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowEmptyConfirm(true)}
            className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
          >
            Empty Trash
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <div className="divide-y border rounded-lg bg-card overflow-hidden">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 text-xs">
                  <div className="flex items-center gap-2.5 flex-1">
                    <Skeleton className="h-4 w-4 rounded shrink-0" />
                    <Skeleton className="h-3.5 w-40 rounded" />
                    <Skeleton className="h-3 w-24 rounded shrink-0" />
                  </div>
                  <Skeleton className="h-7 w-16 rounded shrink-0" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <div className="divide-y border rounded-lg bg-card overflow-hidden">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 text-xs">
                  <div className="flex items-center gap-2.5 flex-1">
                    <Skeleton className="h-4 w-4 rounded shrink-0" />
                    <Skeleton className="h-3.5 w-48 rounded" />
                    <Skeleton className="h-3 w-20 rounded shrink-0" />
                  </div>
                  <Skeleton className="h-7 w-16 rounded shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : totalItems === 0 ? (
        <Card className="shadow-none border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Trash2 className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <p className="text-sm font-medium text-foreground">Trash is empty</p>
            <p className="text-xs text-muted-foreground mt-1">
              Deleted files and folders will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Trashed Folders */}
          {folders.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Folders ({folders.length})
              </h2>
              <div className="divide-y border rounded-lg bg-card overflow-hidden">
                {folders.map((folder) => (
                  <div
                    key={folder.id}
                    className="flex items-center justify-between p-3 text-xs hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                      <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium text-foreground truncate min-w-0 flex-1">
                        {folder.name}
                      </span>
                      {folder.deletedAt && (
                        <span className="text-[11px] text-muted-foreground hidden sm:inline shrink-0">
                          Deleted {formatDate(folder.deletedAt)}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRestoreTarget({ id: folder.id, name: folder.name, type: 'folder' })}
                      className="h-7 text-xs gap-1.5"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trashed Files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Files ({files.length})
              </h2>
              <div className="divide-y border rounded-lg bg-card overflow-hidden">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-3 text-xs hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium text-foreground truncate min-w-0 flex-1">
                        {file.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {formatBytes(file.size)}
                      </span>
                      {file.deletedAt && (
                        <span className="text-[11px] text-muted-foreground hidden sm:inline shrink-0">
                          Deleted {formatDate(file.deletedAt)}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRestoreTarget({ id: file.id, name: file.name, type: 'file' })}
                      className="h-7 text-xs gap-1.5"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirm Restore Dialog */}
      <ConfirmRestoreDialog
        open={!!restoreTarget}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
        itemName={restoreTarget?.name}
        itemType={restoreTarget?.type}
        isRestoring={isRestoring}
        onConfirm={handleConfirmRestore}
      />

      {/* Reusable Confirm Delete Dialog for Emptying Trash */}
      <ConfirmDeleteDialog
        open={showEmptyConfirm}
        onOpenChange={setShowEmptyConfirm}
        title="Empty Trash Permanently?"
        description={`All ${totalItems} items in trash will be permanently deleted from S3 storage and cannot be recovered.`}
        warning="You can not undo this action"
        confirmText="Empty Trash"
        isDeleting={isEmptying}
        onConfirm={handleEmptyTrash}
      />
    </div>
  );
};
