import React, { useState, useEffect } from 'react';
import type { FileItem } from '@/types';
import { fileApi, extractErrorMessage } from '@/lib/api';
import { formatBytes, formatDate } from '@/lib/formatters';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Download,
  Loader2,
  FileAudio,
  File,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

interface FilePreviewDialogProps {
  file: FileItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleteRequest?: (file: FileItem) => void;
}

export const FilePreviewDialog: React.FC<FilePreviewDialogProps> = ({
  file,
  open,
  onOpenChange,
  onDeleteRequest,
}) => {
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);

  useEffect(() => {
    if (!open || !file) {
      setDownloadUrl(null);
      setTextContent(null);
      return;
    }

    let isMounted = true;
    const fetchUrlAndContent = async () => {
      setIsLoadingUrl(true);
      try {
        const data = await fileApi.getDownloadUrl(file.id);
        if (!isMounted) return;
        setDownloadUrl(data.downloadUrl);

        // If it's a plain text or code file, fetch the content to preview it
        const isTextLike =
          file.mimeType.startsWith('text/') ||
          file.mimeType === 'application/json' ||
          file.mimeType === 'application/javascript' ||
          file.name.endsWith('.md') ||
          file.name.endsWith('.ts') ||
          file.name.endsWith('.tsx') ||
          file.name.endsWith('.js') ||
          file.name.endsWith('.json') ||
          file.name.endsWith('.txt');

        if (isTextLike && file.size < 1024 * 1024 * 2) {
          // Under 2MB
          try {
            const res = await fetch(data.downloadUrl);
            const text = await res.text();
            if (isMounted) setTextContent(text);
          } catch {
            // preview fallback to card
          }
        }
      } catch (err) {
        toast.error(extractErrorMessage(err));
      } finally {
        if (isMounted) setIsLoadingUrl(false);
      }
    };

    fetchUrlAndContent();

    return () => {
      isMounted = false;
    };
  }, [open, file]);

  if (!file) return null;

  const isImage = file.mimeType.startsWith('image/');
  const isVideo = file.mimeType.startsWith('video/');
  const isAudio = file.mimeType.startsWith('audio/');
  const isPdf = file.mimeType === 'application/pdf' || file.name.endsWith('.pdf');

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, '_blank');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="sm:max-w-3xl w-full p-4 sm:p-5 max-h-[88vh] sm:max-h-[85vh] flex flex-col overflow-hidden"
      >
        <DialogHeader className="pb-3 border-b shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-sm font-semibold truncate" title={file.name}>
                {file.name}
              </DialogTitle>
              <p className="text-[11px] text-muted-foreground pt-0.5">
                {formatBytes(file.size)} • {formatDate(file.updatedAt)}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={!downloadUrl}
                className="h-8 text-xs gap-1.5"
              >
                <Download className="h-3.5 w-3.5" /> <span className="hidden xs:inline">Download</span>
              </Button>
              {onDeleteRequest && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    onOpenChange(false);
                    onDeleteRequest(file);
                  }}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  title="Move to trash"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                title="Close"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Preview Area */}
        <div className="py-2 flex items-center justify-center min-h-[220px] max-h-[58vh] sm:max-h-[70vh] overflow-auto">
          {isLoadingUrl ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground py-16">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="text-xs">Loading preview...</span>
            </div>
          ) : !downloadUrl ? (
            <div className="text-center py-12 text-xs text-muted-foreground">
              Failed to load preview URL.
            </div>
          ) : isImage ? (
            <div className="flex items-center justify-center w-full">
              <img
                src={downloadUrl}
                alt={file.name}
                className="max-h-[65vh] max-w-full object-contain rounded-md"
              />
            </div>
          ) : isPdf ? (
            <iframe
              src={downloadUrl}
              title={file.name}
              className="w-full h-[65vh] rounded-md border"
            />
          ) : isVideo ? (
            <video
              controls
              src={downloadUrl}
              className="max-h-[65vh] w-full rounded-md"
            />
          ) : isAudio ? (
            <div className="w-full max-w-md p-6 text-center space-y-4">
              <FileAudio className="h-12 w-12 text-muted-foreground mx-auto" />
              <audio controls src={downloadUrl} className="w-full" />
            </div>
          ) : textContent !== null ? (
            <pre className="w-full max-h-[65vh] overflow-auto p-4 text-xs font-mono bg-muted/40 rounded-md border whitespace-pre-wrap break-words text-foreground">
              {textContent}
            </pre>
          ) : (
            /* Fallback generic document preview card */
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <div className="p-4 rounded-xl bg-muted/60 text-muted-foreground">
                <File className="h-10 w-10" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Preview not available for this file type ({file.mimeType})
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="text-xs gap-1.5"
              >
                <Download className="h-3.5 w-3.5" /> Download to view
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
