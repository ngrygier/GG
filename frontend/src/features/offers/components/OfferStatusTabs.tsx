import type { ReactNode } from 'react';
import { StatusTabs, type StatusTab } from '@/components/ui/StatusTabs';
import { STATUS_FILTER_LABELS, STATUS_TONES } from '../format';
import { OFFER_STATUSES, type OfferStatus } from '../types';

interface OfferStatusTabsProps {
  value: OfferStatus | undefined;
  onChange: (status: OfferStatus | undefined) => void;
  /** Główna akcja widoku po prawej stronie paska (np. "Utwórz"). */
  action?: ReactNode;
}

const TABS: readonly StatusTab<OfferStatus>[] = [
  { label: 'Wszystkie' },
  ...OFFER_STATUSES.map((status) => ({
    value: status,
    label: STATUS_FILTER_LABELS[status],
    tone: STATUS_TONES[status],
  })),
];

/** Pasek nad listą ofert: filtr statusu i główna akcja po prawej. */
export function OfferStatusTabs({ value, onChange, action }: OfferStatusTabsProps) {
  return (
    <StatusTabs
      tabs={TABS}
      value={value}
      onChange={onChange}
      label="Filtr statusu ofert"
      action={action}
    />
  );
}
