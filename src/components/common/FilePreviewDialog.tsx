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
import { TextFilePreview } from './TextFilePreview';
import { OfficeFilePreview, type OfficeFileType } from './OfficeFilePreview';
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

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PPTX_MIME =
  'application/vnd.openxmlformats-officedocument.presentationml.presentation';

function getOfficeFileType(file: FileItem): OfficeFileType | null {
  const lowerName = file.name.toLowerCase();
  if (file.mimeType === DOCX_MIME || lowerName.endsWith('.docx')) return 'docx';
  if (file.mimeType === XLSX_MIME || lowerName.endsWith('.xlsx')) return 'xlsx';
  if (file.mimeType === PPTX_MIME || lowerName.endsWith('.pptx')) return 'pptx';
  return null;
}

export const FilePreviewDialog: React.FC<FilePreviewDialogProps> = ({
  file,
  open,
  onOpenChange,
  onDeleteRequest,
}) => {
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [officeBuffer, setOfficeBuffer] = useState<ArrayBuffer | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  useEffect(() => {
    if (!open || !file) {
      setDownloadUrl(null);
      setBlobUrl(null);
      setOfficeBuffer(null);
      setTextContent(null);
      setPreviewError(null);
      return;
    }

    let isMounted = true;
    let createdObjectUrl: string | null = null;

    const loadPreview = async () => {
      setIsLoadingPreview(true);
      setPreviewError(null);
      setBlobUrl(null);
      setOfficeBuffer(null);
      setTextContent(null);

      const lowerName = file.name.toLowerCase();
      const officeType = getOfficeFileType(file);
      const isImage =
        file.mimeType.startsWith('image/') ||
        ['.png', '.svg', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.ico'].some(
          (ext) => lowerName.endsWith(ext)
        );
      const isPdf =
        file.mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
      const isVideo = file.mimeType.startsWith('video/');
      const isAudio = file.mimeType.startsWith('audio/');
      const isTextLike =
        !officeType &&
        !isImage &&
        !isPdf &&
        !isVideo &&
        !isAudio &&
        (file.mimeType.startsWith('text/') ||
          file.mimeType === 'application/json' ||
          file.mimeType === 'application/javascript' ||
          file.mimeType === 'application/csv' ||
          [
            '.md',
            '.markdown',
            '.txt',
            '.csv',
            '.json',
            '.html',
            '.htm',
            '.ts',
            '.tsx',
            '.js',
            '.jsx',
            '.css',
            '.xml',
            '.yaml',
            '.yml',
          ].some((ext) => lowerName.endsWith(ext)));

      // Fetch presigned downloadUrl in parallel (used for Download button & video/audio)
      const downloadPromise = fileApi
        .getDownloadUrl(file.id)
        .then((data) => {
          if (isMounted) setDownloadUrl(data.downloadUrl);
          return data.downloadUrl;
        })
        .catch(() => null);

      try {
        if (officeType) {
          const buffer = await fileApi.getFileArrayBuffer(file.id);
          if (isMounted) setOfficeBuffer(buffer);
        } else if (isImage || isPdf) {
          const rawBlob = await fileApi.getFileBlob(file.id);
          const typedBlob =
            isPdf && rawBlob.type !== 'application/pdf'
              ? new Blob([rawBlob], { type: 'application/pdf' })
              : rawBlob;
          createdObjectUrl = URL.createObjectURL(typedBlob);
          if (isMounted) setBlobUrl(createdObjectUrl);
        } else if (isTextLike && file.size < 1024 * 1024 * 2) {
          const text = await fileApi.getFileContent(file.id);
          if (isMounted) setTextContent(text);
        } else {
          await downloadPromise;
        }
      } catch (err) {
        if (isMounted) {
          const msg = extractErrorMessage(err);
          setPreviewError(msg);
          toast.error(msg);
        }
      } finally {
        await downloadPromise;
        if (isMounted) setIsLoadingPreview(false);
      }
    };

    loadPreview();

    return () => {
      isMounted = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [open, file]);

  if (!file) return null;

  const lowerName = file.name.toLowerCase();
  const officeType = getOfficeFileType(file);
  const isImage =
    file.mimeType.startsWith('image/') ||
    ['.png', '.svg', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.ico'].some(
      (ext) => lowerName.endsWith(ext)
    );
  const isPdf =
    file.mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isVideo = file.mimeType.startsWith('video/');
  const isAudio = file.mimeType.startsWith('audio/');

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, '_blank');
    }
  };

  const mediaSrc = blobUrl || downloadUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="sm:max-w-4xl w-full p-4 sm:p-5 h-[60vh] flex flex-col overflow-hidden"
      >
        <DialogHeader className="pb-3 border-b shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle
                className="text-sm font-semibold truncate"
                title={file.name}
              >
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
                <Download className="h-3.5 w-3.5" />{' '}
                <span className="hidden xs:inline">Download</span>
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
        <div className="flex-1 min-h-0 w-full pt-3 flex flex-col overflow-hidden">
          {isLoadingPreview ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="text-xs">Loading preview...</span>
            </div>
          ) : officeType && officeBuffer ? (
            <OfficeFilePreview
              arrayBuffer={officeBuffer}
              fileType={officeType}
              fileName={file.name}
            />
          ) : isImage && mediaSrc ? (
            <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-auto">
              <img
                src={mediaSrc}
                alt={file.name}
                className="max-h-full max-w-full object-contain rounded-md"
              />
            </div>
          ) : isPdf && mediaSrc ? (
            <iframe
              src={mediaSrc}
              title={file.name}
              className="w-full flex-1 min-h-0 rounded-md border"
            />
          ) : isVideo && downloadUrl ? (
            <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-auto">
              <video
                controls
                src={downloadUrl}
                className="max-h-full max-w-full rounded-md"
              />
            </div>
          ) : isAudio && downloadUrl ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-full max-w-md p-6 text-center space-y-4">
                <FileAudio className="h-12 w-12 text-muted-foreground mx-auto" />
                <audio controls src={downloadUrl} className="w-full" />
              </div>
            </div>
          ) : textContent !== null ? (
            <TextFilePreview
              content={textContent}
              fileName={file.name}
              mimeType={file.mimeType}
            />
          ) : (
            /* Fallback generic document preview card */
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
              <div className="p-4 rounded-xl bg-muted/60 text-muted-foreground">
                <File className="h-10 w-10" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                  {previewError ||
                    `Preview not available for this file type (${file.mimeType})`}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={!downloadUrl}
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
