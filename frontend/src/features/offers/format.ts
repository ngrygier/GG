import type { SelectOption } from '@/components/ui/FormField';
import { OFFER_STATUSES, type OfferClient, type OfferStatus } from './types';

const STATUS_LABELS: Readonly<Record<OfferStatus, string>> = {
  NEW: 'Nowa',
  SENT: 'Wysłana',
  ACCEPTED: 'Zaakceptowana',
  REJECTED: 'Odrzucona',
};

/** Kolumna statusu jest w bazie zwykłym tekstem - nieznaną wartość pokazujemy bez zmian. */
export function getStatusLabel(status: OfferStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export const STATUS_OPTIONS: readonly SelectOption[] = OFFER_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const AMOUNT_FORMAT = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });

/** Kwota w złotych, np. `12 500,00 zł`. */
export function formatAmount(amount: number): string {
  return AMOUNT_FORMAT.format(amount);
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
