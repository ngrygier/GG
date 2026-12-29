import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import type { PanelFilters } from '../offerFilters';
import styles from './OfferFiltersPanel.module.scss';

type Draft = Record<keyof PanelFilters, string>;

function toDraft(filters: PanelFilters): Draft {
  return {
    offerDateFrom: filters.offerDateFrom ?? '',
    offerDateTo: filters.offerDateTo ?? '',
  };
}

/** Ta sama reguła zakresu dat, którą `OfferService.filterOffers` egzekwuje odpowiedzią 400. */
function validate(draft: Draft): Partial<Draft> {
  const errors: Partial<Draft> = {};
  if (draft.offerDateFrom && draft.offerDateTo && draft.offerDateFrom > draft.offerDateTo) {
    errors.offerDateTo = 'Data końcowa nie może być wcześniejsza niż początkowa.';
  }
  return errors;
}

function toFilters(draft: Draft): PanelFilters {
  return {
    offerDateFrom: draft.offerDateFrom || undefined,
    offerDateTo: draft.offerDateTo || undefined,
  };
}

interface OfferFiltersPanelProps {
  value: PanelFilters;
  onApply: (filters: PanelFilters) => void;
}

/**
 * Panel filtrów: zakres daty złożenia (parametry `GET /api/offers`). Status wybiera się nad tabelą, tekst
 * w wyszukiwarce, a kolejność w polu "Sortuj" obok niej.
 */
export function OfferFiltersPanel({ value, onApply }: OfferFiltersPanelProps) {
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

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>
      <div className={styles.range}>
        <TextField
          label="Data złożenia od"
          type="date"
          max="9999-12-31"
          {...fieldProps('offerDateFrom')}
        />
        <TextField
          label="Data złożenia do"
          type="date"
          max="9999-12-31"
          {...fieldProps('offerDateTo')}
        />
      </div>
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
