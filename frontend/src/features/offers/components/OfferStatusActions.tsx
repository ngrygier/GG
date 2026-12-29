import { useState } from 'react';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/useToast';
import { getStatusLabel } from '../format';
import { useUpdateOfferStatus } from '../hooks/useOffers';
import { getStatusActions, type StatusAction } from '../statusTransitions';
import type { Offer } from '../types';
import styles from './OfferStatusActions.module.scss';

interface OfferStatusActionsProps {
  offer: Offer;
  /** Z oferty powstała umowa - nie pozwalamy cofnąć akceptacji. */
  hasContract: boolean;
}

/** Przyciski zmiany statusu (`PATCH /api/offers/{id}/status`) z potwierdzeniem. Wymaga `OFFER_UPDATE`. */
export function OfferStatusActions({ offer, hasContract }: OfferStatusActionsProps) {
  const showToast = useToast();
  const updateStatus = useUpdateOfferStatus();
  const [pending, setPending] = useState<StatusAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setPending(null);
    setError(null);
  };

  const confirm = async () => {
    if (!pending) {
      return;
    }
    setError(null);
    try {
      await updateStatus.mutateAsync({ id: offer.id, status: pending.status });
      showToast(`Status oferty zmieniono na „${getStatusLabel(pending.status)}”.`);
      close();
    } catch (failure) {
      const detail = getErrorDetail(failure);
      setError(detail ? `${getErrorMessage(failure)} (${detail})` : getErrorMessage(failure));
    }
  };

  return (
    <>
      {getStatusActions(offer.status, hasContract).map((action) => (
        <Button key={action.status} variant="ghost" onClick={() => setPending(action)}>
          {action.label}
        </Button>
      ))}

      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Zmienić status na „${getStatusLabel(pending.status)}”?` : ''}
        confirmLabel="Zmień status"
        pendingLabel="Zapisywanie…"
        confirmVariant="accent"
        isPending={updateStatus.isPending}
        onConfirm={() => void confirm()}
        onClose={close}
      >
        {pending && <p>{pending.confirmation}</p>}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
