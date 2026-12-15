import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import { FILTER_LIMITS, validateFieldFilters } from '../designerFilters';
import type { DesignerFieldFilters } from '../types';
import styles from './DesignerFiltersPanel.module.scss';

interface DesignerFiltersPanelProps {
  value: DesignerFieldFilters;
  onApply: (filters: DesignerFieldFilters) => void;
  onClear: () => void;
}

/**
 * Panel filtrów - wyłącznie parametry obsługiwane przez `GET /api/designers`:
 * `firstName`, `lastName`, `email`, `phoneNumber` (fragmenty łączone AND).
 */
export function DesignerFiltersPanel({ value, onApply, onClear }: DesignerFiltersPanelProps) {
  const [draft, setDraft] = useState<DesignerFieldFilters>(value);
  const errors = validateFieldFilters(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasErrors) {
      onApply(draft);
    }
  };

  const field = (name: keyof DesignerFieldFilters) => ({
    maxLength: FILTER_LIMITS[name],
    value: draft[name] ?? '',
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setDraft((current) => ({ ...current, [name]: event.target.value })),
  });

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>

      <TextField label="Imię" {...field('firstName')} />
      <TextField label="Nazwisko" {...field('lastName')} />
      <TextField label="Telefon" placeholder="np. 500 123" {...field('phoneNumber')} />
      <TextField label="E-mail" {...field('email')} />

      <p className={styles.hint}>
        Filtry i wyszukiwarka działają osobno - zastosowanie filtrów czyści wyszukiwany tekst.
      </p>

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
