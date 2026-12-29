import { useState, type FormEvent } from 'react';
import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TextField } from '@/components/ui/FormField';
import { REQUIRED_MESSAGE } from '@/utils/validation';
import { formatAmount } from '../format';
import type { Offer, OfferContract } from '../types';
import { useCreateContractFromOffer } from '../hooks/useOfferContract';
import styles from './CreateContractDialog.module.scss';

/** `@Size(max = 50)` z `ContractFromOfferRequestDTO.contractNumber`. */
const CONTRACT_NUMBER_MAX_LENGTH = 50;

interface CreateContractDialogProps {
  open: boolean;
  offer: Offer;
  onClose: () => void;
  onCreated: (contract: OfferContract) => void;
  /** 409 - oferta ma już umowę albo nie jest zaakceptowana: trzeba odświeżyć dane szczegółów. */
  onConflict: () => void;
}

interface Failure {
  field?: string;
  form?: string;
}

function describeError(error: unknown): Failure {
  if (!isApiError(error)) {
    return { form: getErrorMessage(error) };
  }
  const fieldError = error.fieldErrors.contractNumber;
  if (fieldError) {
    return { field: fieldError };
  }
  const detail = getErrorDetail(error) ?? '';
  if (/^Contract with this number already exists/.test(detail)) {
    return { field: 'Umowa o tym numerze już istnieje.' };
  }
  if (/^Offer already has a contract/.test(detail)) {
    return { form: 'Z tej oferty utworzono już umowę.' };
  }
  if (/accepted offer/.test(detail)) {
    return { form: 'Umowę można utworzyć tylko z zaakceptowanej oferty.' };
  }
  if (error.isNotFound) {
    return { form: 'Ta oferta już nie istnieje.' };
  }
  return { form: getErrorMessage(error) };
}

/**
 * "Utwórz umowę" (`POST /api/contracts/from-offer/{offerId}`). Backend przepisuje klienta i kwotę z oferty
 * i zapisuje umowę jako szkic - użytkownik podaje tylko numer umowy.
 */
export function CreateContractDialog({
  open,
  offer,
  onClose,
  onCreated,
  onConflict,
}: CreateContractDialogProps) {
  const createContract = useCreateContractFromOffer(offer.id);
  const [contractNumber, setContractNumber] = useState('');
  const [failure, setFailure] = useState<Failure>({});

  const close = () => {
    setContractNumber('');
    setFailure({});
    onClose();
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (createContract.isPending) {
      return;
    }
    const value = contractNumber.trim();
    if (value === '') {
      setFailure({ field: REQUIRED_MESSAGE });
      return;
    }
    setFailure({});
    try {
      const contract = await createContract.mutateAsync(value);
      setContractNumber('');
      onCreated(contract);
    } catch (error) {
      setFailure(describeError(error));
      if (isApiError(error) && error.isConflict && !/number/.test(getErrorDetail(error) ?? '')) {
        onConflict();
      }
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title="Utwórz umowę z oferty"
      confirmLabel="Utwórz umowę"
      pendingLabel="Tworzenie…"
      confirmVariant="accent"
      isPending={createContract.isPending}
      onConfirm={() => void submit()}
      onClose={close}
    >
      <p>
        Umowa zostanie utworzona jako szkic dla klienta oferty <strong>{offer.offerNumber}</strong>{' '}
        z wartością {formatAmount(offer.totalAmount)}.
      </p>
      <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
        <TextField
          label="Numer umowy"
          required
          autoComplete="off"
          maxLength={CONTRACT_NUMBER_MAX_LENGTH}
          value={contractNumber}
          error={failure.field}
          disabled={createContract.isPending}
          onChange={(event) => {
            setContractNumber(event.target.value);
            setFailure({});
          }}
        />
      </form>
      {failure.form && (
        <p className={styles.error} role="alert">
          {failure.form}
        </p>
      )}
    </ConfirmDialog>
  );
}
