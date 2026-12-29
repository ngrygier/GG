import { useState, type FormEvent } from 'react';
import { isApiError } from '@/api/ApiError';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TextField } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/useToast';
import { toSubmitFailure, validateSignedDate } from '../contractForm';
import { getStatusLabel, today } from '../format';
import { useUpdateContractStatus } from '../hooks/useContracts';
import { getStatusActions, type StatusAction } from '../statusTransitions';
import type { Contract } from '../types';
import styles from './ContractStatusActions.module.scss';

const MAX_DATE = '9999-12-31';

interface ContractStatusActionsProps {
  contract: Contract;
  /** 404 - umowa zniknęła: trzeba odświeżyć szczegóły. */
  onGone: () => void;
}

/**
 * Przyciski zmiany statusu (`PATCH /api/contracts/{id}/status`) z potwierdzeniem. Podpisanie wymaga daty
 * podpisania; powrót do szkicu lub wysłanej czyści datę. Wymaga `CONTRACT_UPDATE`.
 */
export function ContractStatusActions({ contract, onGone }: ContractStatusActionsProps) {
  const showToast = useToast();
  const updateStatus = useUpdateContractStatus();
  const [pending, setPending] = useState<StatusAction | null>(null);
  const [signedDate, setSignedDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const needsDate = pending?.status === 'SIGNED';

  const open = (action: StatusAction) => {
    setPending(action);
    setSignedDate(action.status === 'SIGNED' ? (contract.signedDate ?? today()) : '');
    setDateError(undefined);
    setError(null);
  };

  const close = () => {
    setPending(null);
    setError(null);
    setDateError(undefined);
  };

  const confirm = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!pending || updateStatus.isPending) {
      return;
    }
    if (needsDate) {
      const message = validateSignedDate(signedDate);
      if (message) {
        setDateError(message);
        return;
      }
    }
    setError(null);
    try {
      await updateStatus.mutateAsync({
        id: contract.id,
        request: { status: pending.status, signedDate: needsDate ? signedDate : null },
      });
      showToast(`Status umowy zmieniono na „${getStatusLabel(pending.status)}”.`);
      close();
    } catch (failure) {
      const { fieldErrors, formError } = toSubmitFailure(failure);
      if (fieldErrors?.signedDate) {
        setDateError(fieldErrors.signedDate);
      } else {
        setError(formError);
      }
      if (isApiError(failure) && failure.isNotFound) {
        onGone();
      }
    }
  };

  return (
    <>
      {getStatusActions(contract.status).map((action) => (
        <Button
          key={action.status}
          variant={action.primary ? 'dark' : 'ghost'}
          onClick={() => open(action)}
        >
          {action.label}
        </Button>
      ))}

      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Zmienić status na „${getStatusLabel(pending.status)}”?` : ''}
        confirmLabel={needsDate ? 'Podpisz umowę' : 'Zmień status'}
        pendingLabel="Zapisywanie…"
        confirmVariant="accent"
        isPending={updateStatus.isPending}
        onConfirm={() => void confirm()}
        onClose={close}
      >
        {pending && <p>{pending.confirmation}</p>}
        {needsDate && (
          <form className={styles.form} onSubmit={(event) => void confirm(event)} noValidate>
            <TextField
              label="Data podpisania"
              type="date"
              required
              max={MAX_DATE}
              value={signedDate}
              error={dateError}
              disabled={updateStatus.isPending}
              onChange={(event) => {
                setSignedDate(event.target.value);
                setDateError(undefined);
              }}
            />
          </form>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
