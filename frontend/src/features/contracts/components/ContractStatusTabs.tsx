import type { ReactNode } from 'react';
import { StatusTabs, type StatusTab } from '@/components/ui/StatusTabs';
import { STATUS_FILTER_LABELS, STATUS_TONES } from '../format';
import { CONTRACT_STATUSES, type ContractStatus } from '../types';

interface ContractStatusTabsProps {
  value: ContractStatus | undefined;
  onChange: (status: ContractStatus | undefined) => void;
  /** Główna akcja widoku po prawej stronie paska ("Utwórz z oferty"). */
  action?: ReactNode;
}

const TABS: readonly StatusTab<ContractStatus>[] = [
  { label: 'Wszystkie' },
  ...CONTRACT_STATUSES.map((status) => ({
    value: status,
    label: STATUS_FILTER_LABELS[status],
    tone: STATUS_TONES[status],
  })),
];

/** Pasek nad listą umów (jak w module Oferty): filtr statusu i główna akcja po prawej. */
export function ContractStatusTabs({ value, onChange, action }: ContractStatusTabsProps) {
  return (
    <StatusTabs
      tabs={TABS}
      value={value}
      onChange={onChange}
      label="Filtr statusu umów"
      action={action}
    />
  );
}
