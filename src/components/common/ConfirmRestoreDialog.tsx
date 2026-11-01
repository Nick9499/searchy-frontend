import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RotateCcw, Loader2, CornerDownLeft } from 'lucide-react';

interface ConfirmRestoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName?: string;
  itemType?: 'file' | 'folder';
  isRestoring?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ConfirmRestoreDialog: React.FC<ConfirmRestoreDialogProps> = ({
  open,
  onOpenChange,
  itemName = 'this item',
  itemType = 'file',
  isRestoring = false,
  onConfirm,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestoring) {
      onConfirm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            Restore {itemType === 'folder' ? 'Folder' : 'File'}
          </DialogTitle>
          <DialogDescription className="text-xs pt-0.5">
            Are you sure you want to restore{' '}
            <span className="font-semibold text-foreground">"{itemName}"</span>? It will be moved back to your Drive.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isRestoring}
              className="text-xs w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isRestoring}
              className="text-xs gap-1.5 w-full sm:w-auto"
              autoFocus
            >
              {isRestoring ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" /> Restoring...
                </span>
              ) : (
                <>
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore</span>
                  <CornerDownLeft className="h-3 w-3 opacity-70" />
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
