import { useState, type ReactNode } from 'react';
import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import formStyles from './Form.module.scss';

interface DeleteDialogProps {
  title: string;
  confirmLabel: string;
  /** Komunikat, gdy element został już usunięty (404), np. przez inną osobę. */
  goneMessage: string;
  children: ReactNode;
  onDelete: () => Promise<unknown>;
  /** Po usunięciu. `gone` - element nie istniał już wcześniej. */
  onDeleted: (gone: boolean) => void;
  onClose: () => void;
}

/** Potwierdzenie usunięcia. Renderowane tylko, gdy ma być widoczne - stan błędu znika razem z oknem. */
export function DeleteDialog({
  title,
  confirmLabel,
  goneMessage,
  children,
  onDelete,
  onDeleted,
  onClose,
}: DeleteDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [isGone, setIsGone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setIsPending(true);
    setError(null);
    try {
      await onDelete();
      onDeleted(false);
    } catch (cause) {
      const gone = isApiError(cause) && cause.isNotFound;
      setIsGone(gone);
      setError(gone ? goneMessage : getErrorMessage(cause));
      setIsPending(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={title}
      confirmLabel={confirmLabel}
      pendingLabel="Usuwanie…"
      isPending={isPending}
      hideConfirm={isGone}
      onConfirm={() => void confirm()}
      onClose={() => (isGone ? onDeleted(true) : onClose())}
    >
      {!isGone && children}
      {error && (
        <p className={formStyles.formError} role="alert">
          {error}
        </p>
      )}
    </ConfirmDialog>
  );
}
