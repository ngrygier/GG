import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cx } from '@/utils/cx';
import styles from './FormField.module.scss';

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

function FieldShell({ id, label, error, required, children }: FieldShellProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/** Pole tekstowe z etykietą i komunikatem błędu (np. z `ApiError.fieldErrors`). */
export function TextField({ label, error, id, className, ...rest }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <FieldShell id={inputId} label={label} error={error} required={rest.required}>
      <input
        id={inputId}
        className={cx(styles.control, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
    </FieldShell>
  );
}

type PasswordFieldProps = Omit<TextFieldProps, 'type'>;

/**
 * Pole hasła z przyciskiem pokazania / ukrycia wpisanej wartości. Wartość jest wyłącznie w stanie formularza -
 * pole niczego nie zapisuje.
 */
export function PasswordField({
  label,
  error,
  id,
  className,
  disabled,
  ...rest
}: PasswordFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const toggleLabel = visible ? 'Ukryj hasło' : 'Pokaż hasło';

  return (
    <FieldShell id={inputId} label={label} error={error} required={rest.required}>
      <div className={styles.passwordControl}>
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={cx(styles.control, styles.passwordInput, error && styles.invalid, className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="off"
          {...rest}
        />
        <button
          type="button"
          className={styles.visibilityToggle}
          aria-label={toggleLabel}
          aria-controls={inputId}
          aria-pressed={visible}
          title={toggleLabel}
          disabled={disabled}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? (
            <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
    </FieldShell>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

/** Wielowierszowe pole tekstowe, np. notatka. */
export function TextAreaField({ label, error, id, className, ...rest }: TextAreaFieldProps) {
  const generatedId = useId();
  const textAreaId = id ?? generatedId;

  return (
    <FieldShell id={textAreaId} label={label} error={error} required={rest.required}>
      <textarea
        id={textAreaId}
        className={cx(styles.control, styles.multiline, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${textAreaId}-error` : undefined}
        {...rest}
      />
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly SelectOption[];
  error?: string;
}

export function SelectField({ label, options, error, id, className, ...rest }: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <FieldShell id={selectId} label={label} error={error} required={rest.required}>
      <select
        id={selectId}
        className={cx(styles.control, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${selectId}-error` : undefined}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
