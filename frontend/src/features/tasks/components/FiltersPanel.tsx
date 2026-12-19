import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import styles from './FiltersPanel.module.scss';

interface FiltersPanelProps {
  hasErrors: boolean;
  onApply: () => void;
  onClear: () => void;
  children: ReactNode;
}

/** Rama panelu filtrów: nagłówek, pola i przyciski. */
export function FiltersPanel({ hasErrors, onApply, onClear, children }: FiltersPanelProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasErrors) {
      onApply();
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>
      {children}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClear}>
          Wyczyść
        </Button>
        <Button type="submit" disabled={hasErrors}>
          Zastosuj
        </Button>
      </div>
    </form>
  );
}

/** Dwa pola dat obok siebie. */
export function DateRange({ children }: { children: ReactNode }) {
  return <div className={styles.dates}>{children}</div>;
}
