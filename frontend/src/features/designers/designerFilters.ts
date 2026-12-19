import {
  DESIGNER_KINDS,
  DESIGNER_SORTS,
  type DesignerKind,
  type DesignerListFilters,
  type DesignerSort,
} from './types';

/**
 * Wyszukiwanie, rodzaj, sortowanie i strona listy projektantów <-> parametry adresu URL, więc link do przefiltrowanej
 * listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** Limit `q` zgodny z walidacją `DesignerController.search` (`@Size`). */
export const SEARCH_MAX_LENGTH = 100;

/** Kolejność backendu, gdy parametr `sort` nie jest wysłany (`DesignerService.DEFAULT_SORT`). */
export const DEFAULT_SORT: DesignerSort = 'id,desc';

export function isDesignerSort(value: string | null): value is DesignerSort {
  return DESIGNER_SORTS.some((sort) => sort === value);
}

export function isDesignerKind(value: string | null): value is DesignerKind {
  return DESIGNER_KINDS.some((kind) => kind === value);
}

/** Strona z adresu URL (`page` od 0, jak w module Klienci). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

/** Nieznane wartości `type` i `sort` są pomijane. */
export function parseDesignerFilters(params: URLSearchParams): DesignerListFilters {
  const type = params.get('type');
  const sort = params.get('sort');
  return {
    q: params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH).trim() || undefined,
    type: isDesignerKind(type) ? type : undefined,
    sort: isDesignerSort(sort) ? sort : undefined,
  };
}

/** Adres listy. Puste filtry i pierwsza strona są pomijane. */
export function toSearchParams(
  { q, type, sort }: DesignerListFilters,
  page: number,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, type, sort })) {
    if (value) {
      params.set(key, value);
    }
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}
