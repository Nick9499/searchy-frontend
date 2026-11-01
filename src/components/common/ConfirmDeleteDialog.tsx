import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  requireConfirmInput = true,
  confirmKeyword = 'delete',
  isDeleting = false,
  onConfirm,
}) => {
  const [confirmInput, setConfirmInput] = useState('');

  useEffect(() => {
    if (open) {
      setConfirmInput('');
    }
  }, [open]);

  const isMatch = requireConfirmInput
    ? confirmInput.trim().toLowerCase() === confirmKeyword.toLowerCase()
    : true;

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
            if (isMatch && !isDeleting) {
              onConfirm();
            }
          }}
        >
          <div className="space-y-3 py-1">
            {/* Orange Warning Banner */}
            {warningText && (
              <div className="flex items-center gap-2 p-2.5 rounded-md border border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-orange-500" />
                <span className="font-medium">{warningText}</span>
              </div>
            )}

            {/* Confirm input box */}
            {requireConfirmInput && (
              <div className="space-y-1.5">
                <Label htmlFor="confirm-delete-input" className="text-xs text-muted-foreground">
                  To confirm, type{' '}
                  <span className="font-semibold text-foreground font-mono">
                    {confirmKeyword}
                  </span>{' '}
                  below:
                </Label>
                <Input
                  id="confirm-delete-input"
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={confirmKeyword}
                  className="font-mono"
                  autoComplete="off"
                  autoFocus
                />
              </div>
            )}
          </div>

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
              disabled={!isMatch || isDeleting}
              className="text-xs gap-1.5 w-full sm:w-auto"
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
