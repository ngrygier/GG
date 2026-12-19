import { paths } from '@/app/paths';

/** Stan nawigacji przekazywany między widokami projektantów - adres listy (z filtrami), do której wracamy. */
export interface DesignersNavigationState {
  from: string;
  /** Edycję otwarto z profilu - "Anuluj" i zapis wracają do niego krokiem wstecz w historii. */
  fromProfile?: boolean;
}

export function isFromProfile(state: unknown): boolean {
  return (state as { fromProfile?: unknown } | null)?.fromProfile === true;
}

/**
 * Adres powrotu do listy projektantów z zachowanymi filtrami. Przyjmuje tylko ścieżki listy projektantów
 * (state pochodzi z nawigacji w aplikacji, ale nie ufamy mu ślepo).
 */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' &&
    (from === paths.designers || from.startsWith(`${paths.designers}?`))
    ? from
    : paths.designers;
}
