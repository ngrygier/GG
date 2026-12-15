import { paths } from '@/app/paths';

/** Stan nawigacji przekazywany między widokami klientów - adres listy (z filtrami), do której wracamy. */
export interface ClientsNavigationState {
  from: string;
  /** Edycję otwarto z profilu - "Anuluj" i zapis wracają do niego krokiem wstecz w historii. */
  fromProfile?: boolean;
}

export function isFromProfile(state: unknown): boolean {
  return (state as { fromProfile?: unknown } | null)?.fromProfile === true;
}

/**
 * Adres powrotu do listy klientów z zachowanymi filtrami. Przyjmuje tylko ścieżki listy klientów
 * (state pochodzi z nawigacji w aplikacji, ale nie ufamy mu ślepo).
 */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' &&
    (from === paths.clients || from.startsWith(`${paths.clients}?`))
    ? from
    : paths.clients;
}
