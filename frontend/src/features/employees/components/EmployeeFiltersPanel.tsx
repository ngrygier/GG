import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import { isEmployeePosition } from '../employeeFilters';
import { POSITION_OPTIONS } from '../format';
import type { EmployeePosition } from '../types';
import styles from './EmployeeFiltersPanel.module.scss';

const FILTER_OPTIONS: readonly SelectOption[] = [
  { value: '', label: 'Wszystkie' },
  ...POSITION_OPTIONS,
];

interface EmployeeFiltersPanelProps {
  value: EmployeePosition | undefined;
  onApply: (position: EmployeePosition | undefined) => void;
}

/**
 * Panel filtrów: stanowisko (`position` w `GET /api/employees`). Pozostałe parametry backendu
 * (`firstName`, `lastName`) zastępuje wyszukiwarka.
 */
export function EmployeeFiltersPanel({ value, onApply }: EmployeeFiltersPanelProps) {
  const [draft, setDraft] = useState<string>(value ?? '');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(isEmployeePosition(draft) ? draft : undefined);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p className={styles.heading}>Filtry</p>
      <SelectField
        label="Stanowisko"
        options={FILTER_OPTIONS}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={() => onApply(undefined)}>
          Wyczyść
        </Button>
        <Button type="submit">Zastosuj</Button>
      </div>
    </form>
  );
}
