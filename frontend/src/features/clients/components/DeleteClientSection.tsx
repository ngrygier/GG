import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { describeDeleteClientError, type DeleteClientErrorInfo } from '../deleteClientError';
import { useDeleteClient } from '../hooks/useDeleteClient';
import styles from './DeleteClientSection.module.scss';

interface DeleteClientSectionProps {
  clientId: number;
  clientName: string;
  /** Po usunięciu albo gdy klient okazał się już usunięty (404) - powrót do listy. */
  onDeleted: () => void;
}

/**
 * Usuwanie klienta - dostępne wyłącznie w edycji. Potwierdzenie w oknie modalnym; 409 (powiązane oferty,
 * projekty lub prowizje) jest pokazywane w tym samym oknie i nic nie zostaje usunięte.
 */
export function DeleteClientSection({ clientId, clientName, onDeleted }: DeleteClientSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DeleteClientErrorInfo | null>(null);
  const deleteClientMutation = useDeleteClient();
  const headingId = useId();
  /** Usunięcie niemożliwe (409 albo klient już nie istnieje) - okno pokazuje tylko przyczynę. */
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
      await deleteClientMutation.mutateAsync(clientId);
      onDeleted();
    } catch (error) {
      setErrorInfo(describeDeleteClientError(error));
    }
  };

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className={styles.title}>
          Usuń klienta
        </h2>
        <p className={styles.description}>
          Usunięcie jest nieodwracalne. Klienta z ofertami, projektami lub prowizjami projektantów
          nie można usunąć.
        </p>
      </div>
      <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setDialogOpen(true)}>
        Usuń klienta
      </Button>

      <ConfirmDialog
        open={dialogOpen}
        title={blocked ? 'Nie można usunąć klienta' : 'Usunąć klienta?'}
        confirmLabel="Usuń klienta"
        pendingLabel="Usuwanie…"
        isPending={deleteClientMutation.isPending}
        hideConfirm={blocked}
        onConfirm={() => void confirmDelete()}
        onClose={closeDialog}
      >
        {!blocked && (
          <p>
            Klient <strong>{clientName}</strong> zostanie trwale usunięty razem ze wszystkimi
            adresami. Tej operacji nie można cofnąć.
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
