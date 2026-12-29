import type { SelectOption } from '@/components/ui/FormField';
import type { StatusTone } from '@/components/ui/StatusBadge';
import {
  CONTRACT_STATUSES,
  type ContractClient,
  type ContractOfferStatus,
  type ContractProjectStatus,
  type ContractStatus,
} from './types';

const STATUS_LABELS: Readonly<Record<ContractStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  SIGNED: 'Podpisana',
};

/** Kolory kropek statusu: szkic - szary, wysłana - pomarańczowy, podpisana - zielony (jak w Ofertach). */
export const STATUS_TONES: Readonly<Record<ContractStatus, StatusTone>> = {
  DRAFT: 'neutral',
  SENT: 'warning',
  SIGNED: 'success',
};

/** Etykiety przycisków filtra statusu nad listą (liczba mnoga). */
export const STATUS_FILTER_LABELS: Readonly<Record<ContractStatus, string>> = {
  DRAFT: 'Szkice',
  SENT: 'Wysłane',
  SIGNED: 'Podpisane',
};

/** Nieznaną wartość (np. z nowszej wersji backendu) pokazujemy bez zmian. */
export function getStatusLabel(status: ContractStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export const STATUS_OPTIONS: readonly SelectOption[] = CONTRACT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const OFFER_STATUS_LABELS: Readonly<Record<ContractOfferStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  ACCEPTED: 'Zaakceptowana',
  REJECTED: 'Odrzucona',
};

export function getOfferStatusLabel(status: ContractOfferStatus): string {
  return OFFER_STATUS_LABELS[status] ?? status;
}

const PROJECT_STATUS_LABELS: Readonly<Record<ContractProjectStatus, string>> = {
  PENDING: 'Oczekujący',
  TO_MEASURE: 'Do pomiaru',
  IN_PRODUCTION: 'Produkcja',
  TO_PAY: 'Do zapłaty',
  COMPLETED: 'Zakończony',
};

export function getProjectStatusLabel(status: ContractProjectStatus): string {
  return PROJECT_STATUS_LABELS[status] ?? status;
}

const AMOUNT_FORMAT = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });

/** Kwota w złotych, np. `12 500,00 zł`. */
export function formatAmount(amount: number): string {
  return AMOUNT_FORMAT.format(amount);
}

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Europe/Warsaw',
});

/** Dzisiejsza data w Polsce jako `yyyy-MM-dd`. */
export function today(): string {
  const parts = Object.fromEntries(
    DATE_PARTS.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Klienci do pola wyboru; przy powtarzającej się nazwie dodajemy e-mail, żeby dało się ich odróżnić. */
export function toClientOptions(clients: readonly ContractClient[]): SelectOption[] {
  const counts = new Map<string, number>();
  for (const { displayName } of clients) {
    counts.set(displayName, (counts.get(displayName) ?? 0) + 1);
  }
  return clients.map(({ id, displayName, email }) => ({
    value: String(id),
    label: (counts.get(displayName) ?? 0) > 1 ? `${displayName} (${email})` : displayName,
  }));
}
