import {
  PROJECT_SORTS,
  PROJECT_STATUSES,
  type ProjectListFilters,
  type ProjectListParams,
  type ProjectSort,
} from './types';

/**
 * Filtry listy projektów <-> parametry adresu URL. Nazwy parametrów są takie same jak w API
 * (`GET /api/projects`), więc link do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć.
 */

/** `@Size(max = 100)` parametrów `q` i `city` w `ProjectController`. */
export const SEARCH_MAX_LENGTH = 100;
export const CITY_MAX_LENGTH = 100;

/** Pola panelu filtrów (wyszukiwarka i status mają własne kontrolki nad tabelą). */
export type PanelFilters = Omit<ProjectListFilters, 'q' | 'status'>;

/** Domyślna kolejność listy - jak `ProjectService.DEFAULT_SORT` (`id` rosnąco). */
export const DEFAULT_SORT: ProjectSort = 'id,asc';

export function isProjectSort(value: string): value is ProjectSort {
  return (PROJECT_SORTS as readonly string[]).includes(value);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Największa wartość `Integer` w Javie - typ identyfikatorów w backendzie. */
const MAX_ID = 2_147_483_647;

function readDate(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  return value && ISO_DATE.test(value) ? value : undefined;
}

function readId(params: URLSearchParams, key: string): number | undefined {
  const value = params.get(key) ?? '';
  if (!/^\d{1,10}$/.test(value)) {
    return undefined;
  }
  const id = Number(value);
  return id > 0 && id <= MAX_ID ? id : undefined;
}

function readText(params: URLSearchParams, key: string, max: number): string | undefined {
  return params.get(key)?.trim().slice(0, max) || undefined;
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
export function compactFilters<T extends ProjectListFilters>(filters: T): T {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  ) as T;
}

export function parseProjectFilters(params: URLSearchParams): ProjectListFilters {
  const endDateFrom = readDate(params, 'endDateFrom');
  const endDateTo = readDate(params, 'endDateTo');
  // Odwrócony zakres backend odrzuca (400) - z adresu przyjmujemy tylko poprawny.
  const validRange = !endDateFrom || !endDateTo || endDateFrom <= endDateTo;
  return compactFilters<ProjectListFilters>({
    q: readText(params, 'q', SEARCH_MAX_LENGTH),
    clientId: readId(params, 'clientId'),
    status: PROJECT_STATUSES.find((status) => status === params.get('status')),
    city: readText(params, 'city', CITY_MAX_LENGTH),
    endDateFrom: validRange ? endDateFrom : undefined,
    endDateTo: validRange ? endDateTo : undefined,
    // Domyślna kolejność nie trafia do adresu ani do zapytania - backend stosuje ją sam.
    sort: PROJECT_SORTS.find((sort) => sort !== DEFAULT_SORT && sort === params.get('sort')),
  });
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

export function toSearchParams({ page, ...filters }: ProjectListParams): URLSearchParams {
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
export function countFilters(filters: ProjectListFilters): number {
  return Object.keys(compactFilters(filters)).filter((key) => key !== 'sort').length;
}
