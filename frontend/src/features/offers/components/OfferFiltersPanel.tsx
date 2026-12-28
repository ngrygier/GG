import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/FormField';
import { INVALID_AMOUNT_MESSAGE, parseAmount, toAmountInput } from '../amount';
import { STATUS_OPTIONS } from '../format';
import type { PanelFilters } from '../offerFilters';
import { OFFER_STATUSES } from '../types';
import { ClientSelect } from './ClientSelect';
import styles from './OfferFiltersPanel.module.scss';

type Draft = Record<keyof PanelFilters, string>;

function toDraft(filters: PanelFilters): Draft {
  return {
    clientId: filters.clientId === undefined ? '' : String(filters.clientId),
    status: filters.status ?? '',
    offerDateFrom: filters.offerDateFrom ?? '',
    offerDateTo: filters.offerDateTo ?? '',
    amountFrom: filters.amountFrom === undefined ? '' : toAmountInput(filters.amountFrom),
    amountTo: filters.amountTo === undefined ? '' : toAmountInput(filters.amountTo),
  };
}

/** Te same reguły zakresów, które `OfferService.filterOffers` egzekwuje odpowiedzią 400. */
function validate(draft: Draft): Partial<Draft> {
  const errors: Partial<Draft> = {};
  if (draft.offerDateFrom && draft.offerDateTo && draft.offerDateFrom > draft.offerDateTo) {
    errors.offerDateTo = 'Data końcowa nie może być wcześniejsza niż początkowa.';
  }
  const from = parseAmount(draft.amountFrom);
  const to = parseAmount(draft.amountTo);
  if (draft.amountFrom.trim() && from === null) {
    errors.amountFrom = INVALID_AMOUNT_MESSAGE;
  }
  if (draft.amountTo.trim() && to === null) {
    errors.amountTo = INVALID_AMOUNT_MESSAGE;
  } else if (from !== null && to !== null && from > to) {
    errors.amountTo = 'Kwota końcowa nie może być mniejsza niż początkowa.';
  }
  return errors;
}

function toFilters(draft: Draft): PanelFilters {
  return {
    clientId: draft.clientId ? Number(draft.clientId) : undefined,
    status: OFFER_STATUSES.find((status) => status === draft.status),
    offerDateFrom: draft.offerDateFrom || undefined,
    offerDateTo: draft.offerDateTo || undefined,
    amountFrom: parseAmount(draft.amountFrom) ?? undefined,
    amountTo: parseAmount(draft.amountTo) ?? undefined,
  };
}

interface OfferFiltersPanelProps {
  value: PanelFilters;
  onApply: (filters: PanelFilters) => void;
}

/** Panel filtrów - wyłącznie parametry obsługiwane przez `GET /api/offers`. */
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
      <ClientSelect emptyLabel="Wszyscy" {...fieldProps('clientId')} />
      <SelectField
        label="Status"
        options={[{ value: '', label: 'Wszystkie' }, ...STATUS_OPTIONS]}
        {...fieldProps('status')}
      />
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
      <div className={styles.range}>
        <TextField label="Kwota od (zł)" inputMode="decimal" {...fieldProps('amountFrom')} />
        <TextField label="Kwota do (zł)" inputMode="decimal" {...fieldProps('amountTo')} />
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
