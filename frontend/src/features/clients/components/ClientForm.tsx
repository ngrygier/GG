import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Building2, MapPin, Phone, Plus, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/SegmentedControl';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import {
  addressErrorKey,
  CLIENT_LIMITS,
  createEmptyAddress,
  isAddressErrorKey,
  validateClientForm,
  type AddressFieldName,
  type ClientFormErrors,
  type ClientFormSubmitResult,
  type ClientFormValues,
  type ClientKind,
} from '../clientForm';
import { AddressFields } from './AddressFields';
import styles from './ClientForm.module.scss';

type ClientTextField = 'firstName' | 'lastName' | 'companyName' | 'email' | 'phoneNumber';

const KIND_OPTIONS: readonly SegmentedOption<ClientKind>[] = [
  { value: 'INDIVIDUAL', label: 'Osoba prywatna' },
  { value: 'COMPANY', label: 'Firma' },
];

const NAME_FIELDS: readonly ClientTextField[] = ['firstName', 'lastName', 'companyName'];

interface ClientFormProps {
  initialValues: ClientFormValues;
  submitLabel: string;
  submittingLabel: string;
  /**
   * Zapis. Zwraca wynik tylko przy niepowodzeniu (błędy pól / komunikat); po sukcesie strona przechodzi dalej.
   */
  onSubmit: (values: ClientFormValues) => Promise<ClientFormSubmitResult | undefined>;
  onCancel: () => void;
  /** Adresy w formularzu - przy dodawaniu wysyłane razem z klientem. */
  withAddresses?: boolean;
}

function without(errors: ClientFormErrors, keys: readonly string[]): ClientFormErrors {
  return Object.fromEntries(Object.entries(errors).filter(([key]) => !keys.includes(key)));
}

/** Formularz danych klienta (osoba prywatna albo firma, kontakt, adresy). Wspólny dla dodawania i edycji. */
export function ClientForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
  withAddresses = false,
}: ClientFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ClientFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu na pierwszy błąd - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  const isCompany = values.kind === 'COMPANY';
  const canAddAddress = values.addresses.length < CLIENT_LIMITS.addresses;

  // Efekt działa po zatwierdzeniu renderu, więc pola mają już `aria-invalid` (także po asynchronicznej odpowiedzi API).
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

  const focusFirstProblem = () => setFocusRequest((count) => count + 1);

  const setField = (field: ClientTextField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => without(current, [field]));
  };

  const setKind = (kind: ClientKind) => {
    setValues((current) => ({ ...current, kind }));
    setErrors((current) => without(current, NAME_FIELDS));
  };

  const setAddressField = (index: number, field: AddressFieldName, value: string) => {
    setValues((current) => ({
      ...current,
      addresses: current.addresses.map((address, i) =>
        i === index ? { ...address, [field]: value } : address,
      ),
    }));
    setErrors((current) => without(current, [addressErrorKey(index, field)]));
  };

  const addAddress = () => {
    setValues((current) =>
      current.addresses.length < CLIENT_LIMITS.addresses
        ? { ...current, addresses: [...current.addresses, createEmptyAddress()] }
        : current,
    );
  };

  const removeAddress = (index: number) => {
    setValues((current) => ({
      ...current,
      addresses: current.addresses.filter((_, i) => i !== index),
    }));
    // Indeksy kolejnych adresów się przesuwają - błędy adresów zostaną wyliczone ponownie przy zapisie.
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => !isAddressErrorKey(key))),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateClientForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError(VALIDATION_SUMMARY);
      focusFirstProblem();
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    const result = await onSubmit(values);
    if (result) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.formError ?? null);
      setIsSubmitting(false);
      focusFirstProblem();
    }
  };

  const textField = (field: ClientTextField) => ({
    name: field,
    value: values[field],
    error: errors[field],
    disabled: isSubmitting,
    onChange: (event: ChangeEvent<HTMLInputElement>) => setField(field, event.target.value),
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <div className={styles.kind}>
        <span className={styles.kindLabel}>Rodzaj klienta</span>
        <SegmentedControl
          label="Rodzaj klienta"
          options={KIND_OPTIONS}
          value={values.kind}
          onChange={setKind}
        />
      </div>

      <SectionCard
        title={isCompany ? 'Dane firmy' : 'Dane klienta'}
        icon={isCompany ? Building2 : User}
      >
        <div className={styles.grid}>
          {isCompany && (
            <div className={styles.fullWidth}>
              <TextField
                label="Nazwa firmy"
                required
                maxLength={CLIENT_LIMITS.companyName}
                autoComplete="organization"
                {...textField('companyName')}
              />
            </div>
          )}
          <TextField
            label={isCompany ? 'Imię osoby kontaktowej' : 'Imię'}
            required={!isCompany}
            maxLength={CLIENT_LIMITS.firstName}
            autoComplete="given-name"
            {...textField('firstName')}
          />
          <TextField
            label={isCompany ? 'Nazwisko osoby kontaktowej' : 'Nazwisko'}
            required={!isCompany}
            maxLength={CLIENT_LIMITS.lastName}
            autoComplete="family-name"
            {...textField('lastName')}
          />
        </div>
        {isCompany && <p className={styles.hint}>Osoba kontaktowa jest opcjonalna.</p>}
      </SectionCard>

      <SectionCard title="Dane kontaktowe" icon={Phone}>
        <div className={styles.grid}>
          <TextField
            label="Adres e-mail"
            type="email"
            required
            maxLength={CLIENT_LIMITS.email}
            autoComplete="email"
            {...textField('email')}
          />
          <TextField
            label="Numer telefonu"
            type="tel"
            required
            placeholder="np. 500 123 456"
            maxLength={CLIENT_LIMITS.phoneNumber}
            autoComplete="tel"
            {...textField('phoneNumber')}
          />
        </div>
      </SectionCard>

      {withAddresses && (
        <SectionCard title="Adresy" icon={MapPin}>
          <div className={styles.addresses}>
            {values.addresses.length === 0 && (
              <p className={styles.hint}>
                Klient nie ma jeszcze adresu. Możesz dodać go teraz lub później.
              </p>
            )}
            {values.addresses.map((address, index) => (
              <AddressFields
                key={address.key}
                index={index}
                address={address}
                errors={errors}
                disabled={isSubmitting}
                onChange={(field, value) => setAddressField(index, field, value)}
                onRemove={() => removeAddress(index)}
              />
            ))}
            {errors.addresses && <p className={styles.fieldError}>{errors.addresses}</p>}
            <div>
              <Button
                variant="ghost"
                icon={<Plus size={14} />}
                onClick={addAddress}
                disabled={isSubmitting || !canAddAddress}
              >
                Dodaj adres
              </Button>
              {!canAddAddress && (
                <p className={styles.hint}>Osiągnięto limit {CLIENT_LIMITS.addresses} adresów.</p>
              )}
            </div>
          </div>
        </SectionCard>
      )}

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
