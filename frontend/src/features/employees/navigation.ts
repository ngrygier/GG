import { paths } from '@/app/paths';

/** Stan nawigacji przekazywany między widokami pracowników - adres listy (z filtrami), do której wracamy. */
export interface EmployeesNavigationState {
  from: string;
  /** Edycję otwarto z profilu - "Anuluj" i zapis wracają do niego krokiem wstecz w historii. */
  fromProfile?: boolean;
}

export function isFromProfile(state: unknown): boolean {
  return (state as { fromProfile?: unknown } | null)?.fromProfile === true;
}

/** Adres powrotu do listy z zachowanymi filtrami. Przyjmuje tylko ścieżki listy pracowników. */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' &&
    (from === paths.employees || from.startsWith(`${paths.employees}?`))
    ? from
    : paths.employees;
}
