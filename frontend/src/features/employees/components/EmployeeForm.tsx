import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Briefcase, Phone, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField, type SelectOption } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import {
  EMPLOYEE_LIMITS,
  MAX_DATE,
  validateEmployeeForm,
  type EmployeeFieldName,
  type EmployeeFormErrors,
  type EmployeeFormSubmitResult,
  type EmployeeFormValues,
} from '../employeeForm';
import { POSITION_OPTIONS } from '../format';
import styles from './EmployeeForm.module.scss';

const EMPTY_POSITION: SelectOption = { value: '', label: 'Wybierz stanowisko' };

interface EmployeeFormProps {
  initialValues: EmployeeFormValues;
  submitLabel: string;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: EmployeeFormValues) => Promise<EmployeeFormSubmitResult | undefined>;
  onCancel: () => void;
  /** Pole e-mail konta - tylko przy dodawaniu (backend nie pozwala go później zmienić). */
  withEmail?: boolean;
  /**
   * Dodatkowe sekcje pod "Zatrudnienie" (np. dostęp do systemu w edycji). Ich operacje są niezależne od zapisu
   * formularza - przyciski w nich nie wysyłają formularza.
   */
  extraSections?: ReactNode;
}

/** Formularz danych pracownika, wspólny dla dodawania i edycji. */
export function EmployeeForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  withEmail = false,
  extraSections,
}: EmployeeFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<EmployeeFormErrors>({});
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

  const showProblem = (fieldErrors: EmployeeFormErrors, message: string) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateEmployeeForm(values, withEmail);
    if (Object.keys(validationErrors).length > 0) {
      showProblem(validationErrors, VALIDATION_SUMMARY);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    const result = await onSubmit(values);
    if (result) {
      setIsSubmitting(false);
      showProblem(result.fieldErrors ?? {}, result.formError);
    }
  };

  const field = (name: EmployeeFieldName) => ({
    name,
    value: values[name],
    error: errors[name],
    disabled: isSubmitting,
    required: true,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      {/* autoComplete="off": to dane innej osoby, a przeglądarka podpowiadałaby dane zalogowanego użytkownika. */}
      <SectionCard title="Dane pracownika" icon={User}>
        <div className={styles.grid}>
          <TextField
            label="Imię"
            maxLength={EMPLOYEE_LIMITS.firstName}
            autoComplete="off"
            {...field('firstName')}
          />
          <TextField
            label="Nazwisko"
            maxLength={EMPLOYEE_LIMITS.lastName}
            autoComplete="off"
            {...field('lastName')}
          />
        </div>
      </SectionCard>

      <SectionCard title="Dane kontaktowe" icon={Phone}>
        <div className={styles.grid}>
          {withEmail && (
            <TextField
              label="Adres e-mail"
              type="email"
              maxLength={EMPLOYEE_LIMITS.email}
              autoComplete="off"
              {...field('email')}
            />
          )}
          <TextField
            label="Numer telefonu"
            type="tel"
            placeholder="np. 500 123 456"
            maxLength={EMPLOYEE_LIMITS.phoneNumber}
            autoComplete="off"
            {...field('phoneNumber')}
          />
        </div>
        {withEmail && (
          <p className={styles.hint}>
            Na ten adres e-mail powstanie konto w systemie. Nie da się go później zmienić. Login i
            hasło tymczasowe zobaczysz po zapisaniu.
          </p>
        )}
      </SectionCard>

      <SectionCard title="Zatrudnienie" icon={Briefcase}>
        <div className={styles.grid}>
          <SelectField
            label="Stanowisko"
            options={
              values.position === '' ? [EMPTY_POSITION, ...POSITION_OPTIONS] : POSITION_OPTIONS
            }
            {...field('position')}
          />
          <TextField label="Data zatrudnienia" type="date" max={MAX_DATE} {...field('hireDate')} />
          <TextField
            label="Data zakończenia umowy"
            type="date"
            min={values.hireDate || undefined}
            max={MAX_DATE}
            {...field('contractExpireDate')}
            required={false}
          />
        </div>
        <p className={styles.hint}>
          Stanowisko decyduje o uprawnieniach w systemie. Datę zakończenia umowy pozostaw pustą przy
          umowie na czas nieokreślony.
        </p>
      </SectionCard>

      {extraSections}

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
