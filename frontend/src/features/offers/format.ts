import type { SelectOption } from '@/components/ui/FormField';
import type { StatusTone } from '@/components/ui/StatusBadge';
import { OFFER_STATUSES, type ContractStatus, type OfferClient, type OfferStatus } from './types';

const STATUS_LABELS: Readonly<Record<OfferStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  ACCEPTED: 'Zaakceptowana',
  REJECTED: 'Odrzucona',
};

/** Kolory kropek statusu: szkic - szary, wysłana - pomarańczowy, zaakceptowana - zielony, odrzucona - czerwony. */
export const STATUS_TONES: Readonly<Record<OfferStatus, StatusTone>> = {
  DRAFT: 'neutral',
  SENT: 'warning',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};

/** Etykiety przycisków filtra statusu nad listą (liczba mnoga). */
export const STATUS_FILTER_LABELS: Readonly<Record<OfferStatus, string>> = {
  DRAFT: 'Szkice',
  SENT: 'Wysłane',
  ACCEPTED: 'Zaakceptowane',
  REJECTED: 'Odrzucone',
};

/** Kolumna statusu jest w bazie zwykłym tekstem - nieznaną wartość pokazujemy bez zmian. */
export function getStatusLabel(status: OfferStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export const STATUS_OPTIONS: readonly SelectOption[] = OFFER_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const CONTRACT_STATUS_LABELS: Readonly<Record<ContractStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  SIGNED: 'Podpisana',
};

export function getContractStatusLabel(status: ContractStatus): string {
  return CONTRACT_STATUS_LABELS[status] ?? status;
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

/**
 * Deadline minął, a oferta nadal czeka (szkic lub wysłana). Tylko informacja - status się nie zmienia,
 * backend też go nie zmienia automatycznie.
 */
export function isDeadlinePassed(status: OfferStatus, validUntil: string): boolean {
  return (status === 'DRAFT' || status === 'SENT') && validUntil < today();
}

/** Klienci do pola wyboru; przy powtarzającej się nazwie dodajemy e-mail, żeby dało się ich odróżnić. */
export function toClientOptions(clients: readonly OfferClient[]): SelectOption[] {
  const counts = new Map<string, number>();
  for (const { displayName } of clients) {
    counts.set(displayName, (counts.get(displayName) ?? 0) + 1);
  }
  return clients.map(({ id, displayName, email }) => ({
    value: String(id),
    label: (counts.get(displayName) ?? 0) > 1 ? `${displayName} (${email})` : displayName,
  }));
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Warsaw',
});

/** Data i godzina (`Instant`), np. `29.12.2026, 14:32`. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : DATE_TIME_FORMAT.format(date);
}

/** Rozmiar pliku, np. `245 KB`, `1,2 MB`. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} MB`;
}
