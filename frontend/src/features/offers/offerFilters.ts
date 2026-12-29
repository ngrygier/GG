import {
  OFFER_SORTS,
  OFFER_STATUSES,
  type OfferListFilters,
  type OfferListParams,
  type OfferSort,
} from './types';

/**
 * Filtry listy ofert <-> parametry adresu URL. Nazwy parametrów są takie same jak w API, więc link
 * do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** `@Size` parametru `q` w `OfferController`. */
export const SEARCH_MAX_LENGTH = 100;

/** Pola panelu filtrów (wyszukiwarka, status i sortowanie mają własne kontrolki nad tabelą). */
export type PanelFilters = Omit<OfferListFilters, 'q' | 'status' | 'sort'>;

/** Domyślna kolejność listy - najnowsze według daty złożenia (jak `OfferService.DEFAULT_SORT`). */
export const DEFAULT_SORT: OfferSort = 'offerDate,desc';

export function isOfferSort(value: string): value is OfferSort {
  return (OFFER_SORTS as readonly string[]).includes(value);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function readDate(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  return value && ISO_DATE.test(value) ? value : undefined;
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
export function compactFilters<T extends OfferListFilters>(filters: T): T {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  ) as T;
}

export function parseOfferFilters(params: URLSearchParams): OfferListFilters {
  return compactFilters<OfferListFilters>({
    q: params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH),
    status: OFFER_STATUSES.find((status) => status === params.get('status')),
    offerDateFrom: readDate(params, 'offerDateFrom'),
    offerDateTo: readDate(params, 'offerDateTo'),
    // Domyślna kolejność nie trafia do adresu ani do zapytania - backend stosuje ją sam.
    sort: OFFER_SORTS.find((sort) => sort !== DEFAULT_SORT && sort === params.get('sort')),
  });
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

export function toSearchParams({ page, ...filters }: OfferListParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compactFilters(filters))) {
    params.set(key, String(value));
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}

/** Liczba aktywnych filtrów - sortowanie nie zawęża wyników, więc nie jest liczone. */
export function countFilters(filters: OfferListFilters): number {
  return Object.keys(compactFilters(filters)).filter((key) => key !== 'sort').length;
}
