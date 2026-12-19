import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField, type SelectOption } from '@/components/ui/FormField';
import { FILTER_LIMITS, validatePanelFilters, type PanelFilters } from '../clientFilters';
import type { ClientType } from '../types';
import styles from './ClientFiltersPanel.module.scss';

const TYPE_OPTIONS: readonly SelectOption[] = [
  { value: '', label: 'Wszyscy' },
  { value: 'COMPANY', label: 'Firma' },
  { value: 'INDIVIDUAL', label: 'Osoba prywatna' },
];

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: '', label: 'Wszyscy' },
  { value: 'true', label: 'Aktywni' },
  { value: 'false', label: 'Nieaktywni' },
];

interface ClientFiltersPanelProps {
  value: PanelFilters;
  onApply: (filters: PanelFilters) => void;
  onClear: () => void;
}

/**
 * Panel filtrów - wyłącznie parametry obsługiwane przez `GET /api/clients`:
 * `type`, `active`, `city`, `street`, `createdFrom`, `createdTo`.
 * Imię, nazwisko, firmę, e-mail i telefon obejmuje wyszukiwarka (`q`).
 */
export function ClientFiltersPanel({ value, onApply, onClear }: ClientFiltersPanelProps) {
  const [draft, setDraft] = useState<PanelFilters>(() => ({
    ...value,
    // Nieznany typ z adresu URL nie ma swojej opcji - panel pokazuje wtedy "Wszyscy" i tak samo go zapisuje.
    type: TYPE_OPTIONS.some((option) => option.value === value.type) ? value.type : undefined,
  }));
  const errors = validatePanelFilters(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const update = <K extends keyof PanelFilters>(key: K, fieldValue: PanelFilters[K]) =>
    setDraft((current) => ({ ...current, [key]: fieldValue }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasErrors) {
      onApply(draft);
    }
  };

  const statusValue = draft.active === undefined ? '' : String(draft.active);

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>

      <SelectField
        label="Typ klienta"
        options={TYPE_OPTIONS}
        value={draft.type ?? ''}
        onChange={(event) =>
          update('type', (event.target.value || undefined) as ClientType | undefined)
        }
      />
      <SelectField
        label="Status"
        options={STATUS_OPTIONS}
        value={statusValue}
        onChange={(event) =>
          update('active', event.target.value === '' ? undefined : event.target.value === 'true')
        }
      />
      <TextField
        label="Miejscowość"
        maxLength={FILTER_LIMITS.city}
        value={draft.city ?? ''}
        onChange={(event) => update('city', event.target.value)}
      />
      <TextField
        label="Ulica"
        maxLength={FILTER_LIMITS.street}
        value={draft.street ?? ''}
        onChange={(event) => update('street', event.target.value)}
      />

      <div className={styles.dates}>
        <TextField
          label="Klient od"
          type="date"
          value={draft.createdFrom ?? ''}
          onChange={(event) => update('createdFrom', event.target.value || undefined)}
        />
        <TextField
          label="Klient do"
          type="date"
          value={draft.createdTo ?? ''}
          error={errors.createdTo}
          onChange={(event) => update('createdTo', event.target.value || undefined)}
        />
      </div>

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
