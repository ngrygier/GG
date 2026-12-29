import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Banknote, ClipboardList, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import { STATUS_OPTIONS } from '../format';
import type { OfferStatus } from '../types';
import {
  OFFER_NUMBER_MAX_LENGTH,
  validateOfferForm,
  type OfferFormErrors,
  type OfferFormValues,
  type OfferSubmitFailure,
} from '../offerForm';
import { ClientSelect } from './ClientSelect';
import { OfferStatusBadge } from './OfferStatusBadge';
import styles from './OfferForm.module.scss';

const MAX_DATE = '9999-12-31';

interface OfferFormProps {
  initialValues: OfferFormValues;
  submitLabel: string;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: OfferFormValues) => Promise<OfferSubmitFailure | undefined>;
  onCancel: () => void;
  /**
   * Status wybierany w formularzu (tworzenie). W edycji jest tylko pokazywany - zmienia się go akcjami
   * w szczegółach oferty (`PATCH /api/offers/{id}/status`), a `PUT` wysyła bieżącą wartość.
   */
  statusEditable?: boolean;
  /** Dodatkowe sekcje na końcu formularza (np. załączniki); `disabled` w trakcie zapisu. */
  renderExtraSections?: (disabled: boolean) => ReactNode;
}

/** Formularz oferty - wszystkie pola `OfferRequestDTO`. Wspólny dla dodawania i edycji. */
export function OfferForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  statusEditable = true,
  renderExtraSections,
}: OfferFormProps) {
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

      <SectionCard title="Klient i podstawowe informacje" icon={FileText}>
        <div className={styles.grid}>
          <ClientSelect required emptyLabel="Wybierz klienta…" {...fieldProps('clientId')} />
          <TextField
            label="Numer oferty"
            required
            maxLength={OFFER_NUMBER_MAX_LENGTH}
            autoComplete="off"
            placeholder="np. OF/2026/12/01"
            {...fieldProps('offerNumber')}
          />
          <TextField
            label="Data złożenia"
            type="date"
            required
            max={MAX_DATE}
            {...fieldProps('offerDate')}
          />
          <div>
            <TextField
              label="Deadline"
              type="date"
              required
              min={values.offerDate || undefined}
              max={MAX_DATE}
              {...fieldProps('validUntil')}
            />
            <p className={styles.hint}>
              Ustawiany ręcznie, niezależnie od daty złożenia i wysłania oferty.
            </p>
          </div>
          {statusEditable ? (
            <SelectField
              label="Status"
              required
              options={statusOptions}
              {...fieldProps('status')}
            />
          ) : (
            <div className={styles.readonlyField}>
              <span className={styles.readonlyLabel}>Status</span>
              {values.status && <OfferStatusBadge status={values.status as OfferStatus} />}
              <p className={styles.hint}>Status zmienisz w szczegółach oferty.</p>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Przedmiot oferty" icon={ClipboardList}>
        <TextAreaField
          label="Opis zamówienia"
          rows={6}
          placeholder="np. blat kuchenny z granitu, 3 cm, polerowany, wymiary 240 x 62 cm"
          {...fieldProps('description')}
        />
      </SectionCard>

      <SectionCard title="Wartość oferty" icon={Banknote}>
        <div className={styles.grid}>
          <TextField
            label="Wartość oferty (zł)"
            required
            inputMode="decimal"
            placeholder="np. 12 500,00"
            autoComplete="off"
            {...fieldProps('totalAmount')}
          />
        </div>
      </SectionCard>

      {renderExtraSections?.(isSubmitting)}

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
