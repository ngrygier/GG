import { cx } from '@/utils/cx';
import type { SelectOption } from './FormField';
import styles from './InlineSelect.module.scss';

interface InlineSelectProps {
  label: string;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Lista wyboru z etykietą w tym samym wierszu - do pasków narzędzi (w formularzach: `SelectField`). */
export function InlineSelect({ label, options, value, onChange, className }: InlineSelectProps) {
  const isKnownValue = options.some((option) => option.value === value);

  return (
    <label className={cx(styles.field, className)}>
      <span className={styles.label}>{label}</span>
      <select
        className={styles.select}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {/* Wartość spoza listy (np. z adresu URL) - bez tej opcji przeglądarka pokazałaby pierwszą jako wybraną. */}
        {!isKnownValue && (
          <option value={value} disabled>
            Wybierz…
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
