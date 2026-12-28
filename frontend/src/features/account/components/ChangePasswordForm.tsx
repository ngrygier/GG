import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/FormField';
import { cx } from '@/utils/cx';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import {
  EMPTY_CHANGE_PASSWORD_FORM,
  PASSWORD_MAX_LENGTH,
  PASSWORD_REQUIREMENTS,
  toChangePasswordRequest,
  toChangePasswordSubmitResult,
  validateChangePasswordForm,
  type ChangePasswordFieldName,
  type ChangePasswordFormErrors,
} from '../passwordForm';
import styles from './ChangePasswordForm.module.scss';

interface ChangePasswordFormProps {
  /** Etykieta pola obecnego hasła - przy pierwszym logowaniu to hasło tymczasowe. */
  currentPasswordLabel: string;
  submitLabel: string;
  /** Pola jedno pod drugim (wąski panel) zamiast dwóch kolumn. */
  stacked?: boolean;
  /** Po udanej zmianie - sesja ma już nowy token. */
  onSuccess: () => void;
}

/**
 * Zmiana hasła zalogowanego użytkownika (`POST /auth/change-password`), wspólna dla pierwszego logowania
 * i modułu Ustawienia. Hasła są tylko w stanie formularza i są czyszczone po udanej zmianie.
 */
export function ChangePasswordForm({
  currentPasswordLabel,
  submitLabel,
  stacked = false,
  onSuccess,
}: ChangePasswordFormProps) {
  const { changePassword } = useAuth();
  const [values, setValues] = useState(EMPTY_CHANGE_PASSWORD_FORM);
  const [errors, setErrors] = useState<ChangePasswordFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu na pierwszy błąd - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (focusRequest === 0) {
      return;
    }
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  const showProblem = (fieldErrors: ChangePasswordFormErrors, message: string) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateChangePasswordForm(values);
    if (Object.keys(validationErrors).length > 0) {
      showProblem(validationErrors, VALIDATION_SUMMARY);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    try {
      await changePassword(toChangePasswordRequest(values));
    } catch (error) {
      // 401 kończy sesję i odmontowuje formularz - wtedy nie ma czego aktualizować.
      if (mountedRef.current) {
        setIsSubmitting(false);
        const result = toChangePasswordSubmitResult(error);
        showProblem(result.fieldErrors ?? {}, result.formError);
      }
      return;
    }
    if (mountedRef.current) {
      setValues(EMPTY_CHANGE_PASSWORD_FORM);
      setIsSubmitting(false);
    }
    onSuccess();
  };

  const field = (name: ChangePasswordFieldName) => ({
    name,
    value: values[name],
    error: errors[name],
    disabled: isSubmitting,
    required: true,
    maxLength: PASSWORD_MAX_LENGTH,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <div className={cx(styles.fields, !stacked && styles.columns)}>
        <div className={styles.current}>
          <PasswordField
            label={currentPasswordLabel}
            autoComplete="current-password"
            {...field('currentPassword')}
          />
        </div>
        <div className={styles.newPassword}>
          <PasswordField label="Nowe hasło" autoComplete="new-password" {...field('newPassword')} />
        </div>
        <PasswordField
          label="Powtórz nowe hasło"
          autoComplete="new-password"
          {...field('confirmPassword')}
        />
      </div>
      <p className={styles.hint}>{PASSWORD_REQUIREMENTS}</p>

      <div className={styles.actions}>
        <Button type="submit" fullWidth={stacked} disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
