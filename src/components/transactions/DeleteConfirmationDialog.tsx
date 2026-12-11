import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface DeleteConfirmationDialogProps {
  open: boolean;
  title?: string;
  description: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Reusable confirmation modal for destructive delete actions.
 */
export function DeleteConfirmationDialog({
  open,
  title = 'Delete Transaction',
  description,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteConfirmationDialogProps) {
  return (
    <Modal
      open={open}
      onClose={isDeleting ? () => undefined : onCancel}
      title={title}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-[var(--sw-radius-md)] border border-[var(--sw-expense)]/25 bg-[var(--sw-expense-soft)] p-3.5 text-sm text-[var(--sw-text-primary)]">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sw-expense)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="leading-relaxed text-xs sm:text-sm">{description}</p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>Delete</span>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
