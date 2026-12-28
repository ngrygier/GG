import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Banknote, CalendarDays, FileText, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import { STATUS_OPTIONS } from '../format';
import {
  OFFER_NUMBER_MAX_LENGTH,
  validateOfferForm,
  type OfferFormErrors,
  type OfferFormValues,
  type OfferSubmitFailure,
} from '../offerForm';
import { ClientSelect } from './ClientSelect';
import styles from './OfferForm.module.scss';

const MAX_DATE = '9999-12-31';

interface OfferFormProps {
  initialValues: OfferFormValues;
  submitLabel: string;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: OfferFormValues) => Promise<OfferSubmitFailure | undefined>;
  onCancel: () => void;
}

/** Formularz oferty - wszystkie pola `OfferRequestDTO`. Wspólny dla dodawania i edycji. */
export function OfferForm({ initialValues, submitLabel, onSubmit, onCancel }: OfferFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<OfferFormErrors>({});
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

  const fail = ({ fieldErrors = {}, formError: message }: OfferSubmitFailure) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateOfferForm(values);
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

  const fieldProps = (field: keyof OfferFormValues) => ({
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

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <SectionCard title="Klient" icon={User}>
        <div className={styles.grid}>
          <ClientSelect required emptyLabel="Wybierz klienta…" {...fieldProps('clientId')} />
        </div>
      </SectionCard>

      <SectionCard title="Informacje o ofercie" icon={FileText}>
        <div className={styles.grid}>
          <TextField
            label="Numer oferty"
            required
            maxLength={OFFER_NUMBER_MAX_LENGTH}
            autoComplete="off"
            {...fieldProps('offerNumber')}
          />
          <SelectField label="Status" required options={statusOptions} {...fieldProps('status')} />
        </div>
      </SectionCard>

      <SectionCard title="Terminy" icon={CalendarDays}>
        <div className={styles.grid}>
          <TextField
            label="Data złożenia"
            type="date"
            required
            max={MAX_DATE}
            {...fieldProps('offerDate')}
          />
          <TextField
            label="Deadline (oferta ważna do)"
            type="date"
            required
            min={values.offerDate || undefined}
            max={MAX_DATE}
            {...fieldProps('validUntil')}
          />
        </div>
      </SectionCard>

      <SectionCard title="Wartość i zakres" icon={Banknote}>
        <div className={styles.grid}>
          <TextField
            label="Wartość oferty (zł)"
            required
            inputMode="decimal"
            placeholder="np. 12 500,00"
            autoComplete="off"
            {...fieldProps('totalAmount')}
          />
          <div className={styles.fullWidth}>
            <TextAreaField
              label="Opis zamówienia"
              rows={5}
              placeholder="np. blat kuchenny"
              {...fieldProps('description')}
            />
          </div>
        </div>
      </SectionCard>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
