import type { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { cx } from '@/utils/cx';
import styles from './SearchInput.module.scss';

interface SearchInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'onChange'
> {
  /** Etykieta dla czytników ekranu (pole nie ma widocznej etykiety). */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({ label, value, onChange, className, ...rest }: SearchInputProps) {
  return (
    <div className={cx(styles.wrapper, className)}>
      <Search className={styles.icon} size={16} aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        className={styles.input}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
    </div>
  );
}
