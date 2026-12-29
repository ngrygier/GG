import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, type ButtonVariant } from './Button';
import styles from './ConfirmDialog.module.scss';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel?: string;
  isPending?: boolean;
  /** Ukrywa przycisk potwierdzenia (np. gdy operacji nie da się wykonać) - zostaje tylko zamknięcie. */
  hideConfirm?: boolean;
  /** Wygląd przycisku potwierdzenia; domyślnie `danger` (operacje nieodwracalne). */
  confirmVariant?: ButtonVariant;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Okno potwierdzenia operacji nieodwracalnej, na natywnym `<dialog>` (modalne, z blokadą tła i obsługą Escape).
 * Domyślny fokus jest na "Anuluj", żeby przypadkowy Enter niczego nie usunął.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  pendingLabel,
  cancelLabel = 'Anuluj',
  isPending = false,
  hideConfirm = false,
  confirmVariant = 'danger',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape - zamykamy przez stan komponentu nadrzędnego (i nie w trakcie operacji).
        event.preventDefault();
        if (!isPending) {
          onClose();
        }
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <div className={styles.body}>{children}</div>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose} disabled={isPending} autoFocus>
          {hideConfirm ? 'Zamknij' : cancelLabel}
        </Button>
        {!hideConfirm && (
          <Button variant={confirmVariant} onClick={onConfirm} disabled={isPending}>
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        )}
      </div>
    </dialog>
  );
}
