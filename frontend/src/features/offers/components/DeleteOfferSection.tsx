import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { describeDeleteOfferError, type DeleteOfferErrorInfo } from '../deleteOfferError';
import { useDeleteOffer } from '../hooks/useOffers';
import type { Offer } from '../types';
import styles from './DeleteOfferSection.module.scss';

interface DeleteOfferSectionProps {
  offer: Offer;
  /** Po usunięciu (`gone: false`) albo gdy oferta była już usunięta (`gone: true`) - powrót do listy. */
  onDeleted: (gone: boolean) => void;
}

/**
 * Usuwanie oferty - dostępne w edycji, tylko dla właściciela. Potwierdzenie w oknie modalnym; 409 (powiązany
 * projekt lub umowa) jest pokazywane w tym samym oknie.
 */
export function DeleteOfferSection({ offer, onDeleted }: DeleteOfferSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DeleteOfferErrorInfo | null>(null);
  const deleteOfferMutation = useDeleteOffer();
  const headingId = useId();
  const blocked = errorInfo?.blocked ?? false;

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
      await deleteOfferMutation.mutateAsync(offer.id);
      onDeleted(false);
    } catch (error) {
      setErrorInfo(describeDeleteOfferError(error));
    }
  };

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className={styles.title}>
          Usuń ofertę
        </h2>
        <p className={styles.description}>
          Usunięcie jest nieodwracalne i obejmuje załączniki oferty. Oferty powiązanej z projektem
          lub umową nie można usunąć.
        </p>
      </div>
      <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setDialogOpen(true)}>
        Usuń ofertę
      </Button>

      <ConfirmDialog
        open={dialogOpen}
        title={blocked ? 'Nie można usunąć oferty' : 'Usunąć ofertę?'}
        confirmLabel="Usuń ofertę"
        pendingLabel="Usuwanie…"
        isPending={deleteOfferMutation.isPending}
        hideConfirm={blocked}
        onConfirm={() => void confirmDelete()}
        onClose={closeDialog}
      >
        {!blocked && (
          <p>
            Oferta <strong>{offer.offerNumber}</strong> zostanie trwale usunięta. Tej operacji nie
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
