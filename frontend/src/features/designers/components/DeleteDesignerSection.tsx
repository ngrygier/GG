import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/useToast';
import { describeDeleteDesignerError, type DeleteDesignerErrorInfo } from '../deleteDesignerError';
import { useDeleteDesigner } from '../hooks/useDeleteDesigner';
import styles from './DeleteDesignerSection.module.scss';

interface DeleteDesignerSectionProps {
  designerId: number;
  designerName: string;
  /** Po usunięciu albo gdy projektant okazał się już usunięty (404) - powrót do listy. */
  onDeleted: () => void;
}

/**
 * Usuwanie projektanta - dostępne wyłącznie w edycji. Potwierdzenie w oknie modalnym; 409 (powiązane prowizje)
 * jest pokazywane w tym samym oknie i nic nie zostaje usunięte.
 */
export function DeleteDesignerSection({
  designerId,
  designerName,
  onDeleted,
}: DeleteDesignerSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DeleteDesignerErrorInfo | null>(null);
  const deleteDesignerMutation = useDeleteDesigner();
  const showToast = useToast();
  const headingId = useId();
  /** Usunięcie niemożliwe (409 albo projektant już nie istnieje) - okno pokazuje tylko przyczynę. */
  const blocked = errorInfo?.blocked ?? false;

  const closeDialog = () => {
    if (errorInfo?.gone) {
      onDeleted();
      return;
    }
    setDialogOpen(false);
    setErrorInfo(null);
  };

  const confirmDelete = async () => {
    setErrorInfo(null);
    try {
      await deleteDesignerMutation.mutateAsync(designerId);
      showToast(`Usunięto projektanta: ${designerName}.`);
      onDeleted();
    } catch (error) {
      setErrorInfo(describeDeleteDesignerError(error));
    }
  };

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className={styles.title}>
          Usuń projektanta
        </h2>
        <p className={styles.description}>
          Usunięcie jest nieodwracalne. Projektanta z prowizjami nie można usunąć.
        </p>
      </div>
      <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setDialogOpen(true)}>
        Usuń projektanta
      </Button>

      <ConfirmDialog
        open={dialogOpen}
        title={blocked ? 'Nie można usunąć projektanta' : 'Usunąć projektanta?'}
        confirmLabel="Usuń projektanta"
        pendingLabel="Usuwanie…"
        isPending={deleteDesignerMutation.isPending}
        hideConfirm={blocked}
        onConfirm={() => void confirmDelete()}
        onClose={closeDialog}
      >
        {!blocked && (
          <p>
            Projektant <strong>{designerName}</strong> zostanie trwale usunięty. Tej operacji nie
            można cofnąć.
          </p>
        )}
        {errorInfo && (
          <p className={styles.error} role="alert">
            {errorInfo.message}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
