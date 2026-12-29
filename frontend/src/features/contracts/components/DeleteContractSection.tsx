import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { describeDeleteContractError, type DeleteContractErrorInfo } from '../deleteContractError';
import { useDeleteContract } from '../hooks/useContracts';
import type { Contract } from '../types';
import styles from './DeleteContractSection.module.scss';

interface DeleteContractSectionProps {
  contract: Contract;
  /** Po usunięciu (`gone: false`) albo gdy umowa była już usunięta (`gone: true`) - powrót do listy. */
  onDeleted: (gone: boolean) => void;
}

/**
 * Usuwanie umowy - w edycji, tylko z `CONTRACT_DELETE` (OWNER). Podpisanej umowy backend nie usuwa (409),
 * więc dla niej przycisku nie ma; 409 z innego powodu (np. podpisanie w międzyczasie) jest pokazywane w oknie.
 */
export function DeleteContractSection({ contract, onDeleted }: DeleteContractSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DeleteContractErrorInfo | null>(null);
  const deleteContractMutation = useDeleteContract();
  const headingId = useId();
  const blocked = errorInfo?.blocked ?? false;
  const isSigned = contract.status === 'SIGNED';

  const closeDialog = () => {
    if (errorInfo?.gone) {
      onDeleted(true);
      return;
    }
    setDialogOpen(false);
    setErrorInfo(null);
  };

  const confirmDelete = async () => {
    setErrorInfo(null);
    try {
      await deleteContractMutation.mutateAsync(contract.id);
      onDeleted(false);
    } catch (error) {
      setErrorInfo(describeDeleteContractError(error));
    }
  };

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className={styles.title}>
          Usuń umowę
        </h2>
        <p className={styles.description}>
          {isSigned
            ? 'Podpisana umowa jest dokumentem do przechowywania i nie można jej usunąć.'
            : 'Usunięcie jest nieodwracalne. Oferta, z której utworzono umowę, pozostanie bez zmian.'}
        </p>
      </div>
      {!isSigned && (
        <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setDialogOpen(true)}>
          Usuń umowę
        </Button>
      )}

      <ConfirmDialog
        open={dialogOpen}
        title={blocked ? 'Nie można usunąć umowy' : 'Usunąć umowę?'}
        confirmLabel="Usuń umowę"
        pendingLabel="Usuwanie…"
        isPending={deleteContractMutation.isPending}
        hideConfirm={blocked}
        onConfirm={() => void confirmDelete()}
        onClose={closeDialog}
      >
        {!blocked && (
          <p>
            Umowa <strong>{contract.contractNumber}</strong> zostanie trwale usunięta. Tej operacji
            nie można cofnąć.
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
