import { paths } from '@/app/paths';
import type { UploadIssue } from './attachmentFiles';

/** Stan nawigacji między widokami ofert - adres listy (z filtrami i stroną), do której wracamy. */
export interface OffersNavigationState {
  from: string;
  /** Edycję otwarto ze szczegółów - powrót to krok wstecz w historii. */
  fromDetails?: boolean;
  /** Pliki, których nie udało się dodać zaraz po utworzeniu oferty - pokazywane w edycji. */
  uploadIssues?: UploadIssue[];
}

export function getUploadIssues(state: unknown): UploadIssue[] {
  const issues = (state as { uploadIssues?: unknown } | null)?.uploadIssues;
  return Array.isArray(issues) ? (issues as UploadIssue[]) : [];
}

export function isFromDetails(state: unknown): boolean {
  return (state as { fromDetails?: unknown } | null)?.fromDetails === true;
}

/** Adres powrotu do listy z zachowanymi filtrami; przyjmuje tylko adresy listy ofert. */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && (from === paths.offers || from.startsWith(`${paths.offers}?`))
    ? from
    : paths.offers;
}
