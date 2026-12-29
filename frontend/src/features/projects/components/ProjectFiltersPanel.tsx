import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField, type SelectOption } from '@/components/ui/FormField';
import { CITY_MAX_LENGTH, DEFAULT_SORT, isProjectSort, type PanelFilters } from '../projectFilters';
import type { ProjectSort } from '../types';
import styles from './ProjectFiltersPanel.module.scss';

/** Kolejność wykonuje backend (`sort`) - pola z `ProjectService.SORTABLE_FIELDS`. */
const SORT_OPTIONS: readonly { value: ProjectSort; label: string }[] = [
  { value: 'id,asc', label: 'Najstarsze' },
  { value: 'id,desc', label: 'Najnowsze' },
  { value: 'endDate,asc', label: 'Termin realizacji – najbliższy' },
  { value: 'endDate,desc', label: 'Termin realizacji – najdalszy' },
  { value: 'startDate,desc', label: 'Data rozpoczęcia – najnowsze' },
  { value: 'startDate,asc', label: 'Data rozpoczęcia – najstarsze' },
  { value: 'projectName,asc', label: 'Zamówienie – A–Z' },
  { value: 'projectName,desc', label: 'Zamówienie – Z–A' },
];

interface Draft {
  clientId: string;
  city: string;
  endDateFrom: string;
  endDateTo: string;
  sort: string;
}

function toDraft(filters: PanelFilters): Draft {
  return {
    clientId: filters.clientId ? String(filters.clientId) : '',
    city: filters.city ?? '',
    endDateFrom: filters.endDateFrom ?? '',
    endDateTo: filters.endDateTo ?? '',
    sort: filters.sort ?? DEFAULT_SORT,
  };
}

/** Ta sama reguła zakresu dat, którą `ProjectService.filterProjects` egzekwuje odpowiedzią 400. */
function validate(draft: Draft): Partial<Draft> {
  const errors: Partial<Draft> = {};
  if (draft.endDateFrom && draft.endDateTo && draft.endDateFrom > draft.endDateTo) {
    errors.endDateTo = 'Data końcowa nie może być wcześniejsza niż początkowa.';
  }
  return errors;
}

function toFilters(draft: Draft): PanelFilters {
  return {
    clientId: draft.clientId ? Number(draft.clientId) : undefined,
    city: draft.city.trim() || undefined,
    endDateFrom: draft.endDateFrom || undefined,
    endDateTo: draft.endDateTo || undefined,
    sort: isProjectSort(draft.sort) && draft.sort !== DEFAULT_SORT ? draft.sort : undefined,
  };
}

interface ProjectFiltersPanelProps {
  value: PanelFilters;
  /** `null` - brak `CLIENT_READ`: filtra klienta nie da się wybrać z listy. */
  clientOptions: readonly SelectOption[] | null;
  onApply: (filters: PanelFilters) => void;
}

/**
 * Panel filtrów listy (parametry `GET /api/projects`): klient, miasto montażu, zakres terminu realizacji
 * i kolejność. Status wybiera się zakładkami nad listą, tekst - w wyszukiwarce.
 */
export function ProjectFiltersPanel({ value, clientOptions, onApply }: ProjectFiltersPanelProps) {
  const [draft, setDraft] = useState(() => toDraft(value));
  const errors = validate(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const fieldProps = (field: keyof Draft) => ({
    value: draft[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) => {
      const next = event.target.value;
      setDraft((current) => ({ ...current, [field]: next }));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasErrors) {
      onApply(toFilters(draft));
    }
  };

  // Klient z adresu, którego nie ma na liście (np. usunięty) - bez tej opcji pole pokazałoby "Wszyscy".
  const clients: SelectOption[] = [
    { value: '', label: 'Wszyscy klienci' },
    ...(clientOptions ?? []),
  ];
  if (draft.clientId && !clients.some((option) => option.value === draft.clientId)) {
    clients.push({ value: draft.clientId, label: `Klient #${draft.clientId}` });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>
      {clientOptions && (
        <SelectField label="Klient" options={clients} {...fieldProps('clientId')} />
      )}
      <TextField
        label="Miasto montażu"
        maxLength={CITY_MAX_LENGTH}
        placeholder="np. Kraków"
        {...fieldProps('city')}
      />
      <div className={styles.range}>
        <TextField
          label="Termin realizacji od"
          type="date"
          max="9999-12-31"
          {...fieldProps('endDateFrom')}
        />
        <TextField
          label="Termin realizacji do"
          type="date"
          max="9999-12-31"
          {...fieldProps('endDateTo')}
        />
      </div>
      <SelectField label="Sortowanie" options={SORT_OPTIONS} {...fieldProps('sort')} />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={() => onApply({})}>
          Wyczyść
        </Button>
        <Button type="submit" disabled={hasErrors}>
          Zastosuj
        </Button>
      </div>
    </form>
  );
}
