import { paths } from '@/app/paths';

/** Stan nawigacji między widokami umów - adres listy (ze stroną i kolejnością), do której wracamy. */
export interface ContractsNavigationState {
  from: string;
  /** Edycję otwarto ze szczegółów - powrót to krok wstecz w historii. */
  fromDetails?: boolean;
}

export function isFromDetails(state: unknown): boolean {
  return (state as { fromDetails?: unknown } | null)?.fromDetails === true;
}

/** Adres powrotu do listy z zachowaną stroną; przyjmuje tylko adresy listy umów. */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' &&
    (from === paths.contracts || from.startsWith(`${paths.contracts}?`))
    ? from
    : paths.contracts;
}

/** Lista ofert zawężona do zaakceptowanych - tam powstają nowe umowy. */
export const ACCEPTED_OFFERS_PATH = `${paths.offers}?status=ACCEPTED`;
