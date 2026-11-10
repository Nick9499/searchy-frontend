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
import { AlertTriangle, Loader2, CornerDownLeft } from 'lucide-react';

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  itemName?: string;
  warning?: string | boolean;
  confirmText?: string;
  requireConfirmInput?: boolean;
  confirmKeyword?: string;
  isDeleting?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
  open,
  onOpenChange,
  title = 'Confirm Deletion',
  description,
  itemName,
  warning,
  confirmText = 'Delete',
  isDeleting = false,
  onConfirm,
}) => {
  const warningText =
    typeof warning === 'string'
      ? warning
      : warning
      ? 'You cannot undo this action'
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs pt-0.5">
            {description || (
              <>
                Are you sure you want to delete{' '}
                {itemName ? (
                  <span className="font-semibold text-foreground">"{itemName}"</span>
                ) : (
                  'this item'
                )}
                ?
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isDeleting) {
              onConfirm();
            }
          }}
        >
          {warningText && (
            <div className="py-1">
              <div className="flex items-center gap-2 p-2.5 rounded-md border border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-orange-500" />
                <span className="font-medium">{warningText}</span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isDeleting}
              className="text-xs w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              className="text-xs gap-1.5 w-full sm:w-auto"
              autoFocus
            >
              {isDeleting ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" /> Deleting...
                </span>
              ) : (
                <>
                  <span>{confirmText}</span>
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
