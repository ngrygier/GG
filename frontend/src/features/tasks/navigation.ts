import { paths } from '@/app/paths';

/** Stan nawigacji między widokami modułu - adres listy (z filtrami i stroną), do której wracamy. */
export interface ListNavigationState {
  from: string;
  /** Edycję otwarto ze szczegółów - powrót to krok wstecz w historii. */
  fromDetails?: boolean;
}

export function isFromDetails(state: unknown): boolean {
  return (state as { fromDetails?: unknown } | null)?.fromDetails === true;
}

/** Adres powrotu do listy z zachowanymi filtrami; przyjmuje tylko adresy tej listy. */
export function getListBackTarget(
  state: unknown,
  listPath: typeof paths.tasks | typeof paths.myTasks | typeof paths.announcements,
): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && (from === listPath || from.startsWith(`${listPath}?`))
    ? from
    : listPath;
}
