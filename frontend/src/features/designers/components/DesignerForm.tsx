import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Phone, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import {
  DESIGNER_LIMITS,
  validateDesignerForm,
  VALIDATION_SUMMARY,
  type DesignerFormErrors,
  type DesignerFormField,
  type DesignerFormSubmitResult,
  type DesignerFormValues,
} from '../designerForm';
import styles from './DesignerForm.module.scss';

interface DesignerFormProps {
  initialValues: DesignerFormValues;
  submitLabel: string;
  submittingLabel: string;
  /**
   * Zapis. Zwraca wynik tylko przy niepowodzeniu (błędy pól / komunikat); po sukcesie strona przechodzi dalej.
   */
  onSubmit: (values: DesignerFormValues) => Promise<DesignerFormSubmitResult | undefined>;
  onCancel: () => void;
}

/** Formularz danych projektanta. Wspólny dla dodawania i edycji. */
export function DesignerForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: DesignerFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<DesignerFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu na pierwszy błąd - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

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

  const showProblems = (fieldErrors: DesignerFormErrors, message: string) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateDesignerForm(values);
    if (Object.keys(validationErrors).length > 0) {
      showProblems(validationErrors, VALIDATION_SUMMARY);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    const result = await onSubmit(values);
    if (result) {
      setIsSubmitting(false);
      showProblems(result.fieldErrors ?? {}, result.formError);
    }
  };

  const textField = (field: DesignerFormField) => ({
    name: field,
    required: true,
    maxLength: DESIGNER_LIMITS[field],
    value: values[field],
    error: errors[field],
    disabled: isSubmitting,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    },
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <SectionCard title="Dane projektanta" icon={User}>
        <div className={styles.grid}>
          <TextField label="Imię" autoComplete="given-name" {...textField('firstName')} />
          <TextField label="Nazwisko" autoComplete="family-name" {...textField('lastName')} />
        </div>
      </SectionCard>

      <SectionCard title="Dane kontaktowe" icon={Phone}>
        <div className={styles.grid}>
          <TextField
            label="Numer telefonu"
            type="tel"
            placeholder="np. 500 123 456"
            autoComplete="tel"
            {...textField('phoneNumber')}
          />
          <TextField
            label="Adres e-mail"
            type="email"
            autoComplete="email"
            {...textField('email')}
          />
        </div>
      </SectionCard>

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
