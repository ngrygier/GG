import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Banknote, FilePen } from 'lucide-react';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import {
  CONTRACT_NUMBER_MAX_LENGTH,
  isClientLocked,
  validateContractForm,
  type ContractFormErrors,
  type ContractFormValues,
  type ContractSubmitFailure,
} from '../contractForm';
import { STATUS_OPTIONS, today } from '../format';
import { useContractClient } from '../hooks/useContractRelations';
import type { Contract } from '../types';
import { ClientSelect } from './ClientSelect';
import styles from './ContractForm.module.scss';

const MAX_DATE = '9999-12-31';

/** Klient tylko do odczytu - umowa z oferty albo z projektem (zmiana klienta zostałaby odrzucona). */
function LockedClient({ contract, canRead }: { contract: Contract; canRead: boolean }) {
  const { data, isPending } = useContractClient(contract.clientId, canRead);
  let name = `Klient #${contract.clientId}`;
  if (data) {
    name = data.displayName;
  } else if (canRead && isPending) {
    name = 'Ładowanie…';
  }

  return (
    <div className={styles.readonlyField}>
      <span className={styles.readonlyLabel}>Klient</span>
      <span className={styles.readonlyValue}>{name}</span>
      <p className={styles.hint}>
        {contract.offerId !== null
          ? 'Klient pochodzi z oferty, z której utworzono umowę - nie można go zmienić.'
          : 'Umowa ma powiązany projekt tego klienta - nie można go zmienić.'}
      </p>
    </div>
  );
}

interface ContractFormProps {
  contract: Contract;
  initialValues: ContractFormValues;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: ContractFormValues) => Promise<ContractSubmitFailure | undefined>;
  onCancel: () => void;
}

/**
 * Formularz edycji umowy - pola `ContractRequestDTO` poza projektem (wysyłany bez zmian). Data podpisania
 * jest widoczna i wymagana tylko dla statusu "Podpisana".
 */
export function ContractForm({ contract, initialValues, onSubmit, onCancel }: ContractFormProps) {
  const { session } = useAuth();
  const canReadClients = hasPermission(session, Permissions.CLIENT_READ);
  const clientEditable = !isClientLocked(contract) && canReadClients;
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ContractFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu na pierwszy błąd - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (focusRequest === 0) {
      return;
    }
    const invalidField = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalidField) {
      invalidField.focus();
    } else {
      formErrorRef.current?.scrollIntoView({ block: 'center' });
    }
  }, [focusRequest]);

  const fail = ({ fieldErrors = {}, formError: message }: ContractSubmitFailure) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateContractForm(values);
    if (Object.keys(validationErrors).length > 0) {
      fail({ fieldErrors: validationErrors, formError: VALIDATION_SUMMARY });
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    const failure = await onSubmit(values);
    if (failure) {
      setIsSubmitting(false);
      fail(failure);
    }
  };

  const fieldProps = (field: keyof ContractFormValues) => ({
    name: field,
    value: values[field],
    error: errors[field],
    disabled: isSubmitting,
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    },
  });

  const statusOptions =
    values.status === ''
      ? [{ value: '', label: 'Wybierz status…' }, ...STATUS_OPTIONS]
      : STATUS_OPTIONS;
  const isSigned = values.status === 'SIGNED';

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <SectionCard title="Dane umowy" icon={FilePen}>
        <div className={styles.grid}>
          <TextField
            label="Numer umowy"
            required
            maxLength={CONTRACT_NUMBER_MAX_LENGTH}
            autoComplete="off"
            {...fieldProps('contractNumber')}
          />
          {clientEditable ? (
            <ClientSelect {...fieldProps('clientId')} />
          ) : (
            <LockedClient contract={contract} canRead={canReadClients} />
          )}
          <SelectField
            label="Status"
            required
            options={statusOptions}
            {...fieldProps('status')}
            onChange={(event) => {
              const status = event.target.value;
              // Data podpisania istnieje tylko dla umowy podpisanej - przy podpisaniu podpowiadamy dzisiejszą.
              setValues((current) => ({
                ...current,
                status,
                signedDate:
                  status === 'SIGNED' ? current.signedDate || today() : current.signedDate,
              }));
              setErrors((current) => ({ ...current, status: undefined, signedDate: undefined }));
            }}
          />
          {isSigned ? (
            <TextField
              label="Data podpisania"
              type="date"
              required
              max={MAX_DATE}
              {...fieldProps('signedDate')}
            />
          ) : (
            <div className={styles.readonlyField}>
              <span className={styles.readonlyLabel}>Data podpisania</span>
              <p className={styles.hint}>
                Uzupełniana przy statusie „Podpisana”. Dla szkicu i umowy wysłanej zostanie
                wyczyszczona.
              </p>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Wartość umowy" icon={Banknote}>
        <div className={styles.grid}>
          <div>
            <TextField
              label="Wartość umowy (zł)"
              required
              inputMode="decimal"
              placeholder="np. 12 500,00"
              autoComplete="off"
              {...fieldProps('contractValue')}
            />
            {contract.offerId !== null && (
              <p className={styles.hint}>Przy tworzeniu umowy przepisano wartość z oferty.</p>
            )}
          </div>
        </div>
      </SectionCard>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : 'Zapisz zmiany'}
        </Button>
      </div>
    </form>
  );
}
