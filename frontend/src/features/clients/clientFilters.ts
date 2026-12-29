import type { ClientListFilters, ClientListParams, ClientType } from './types';

/**
 * Filtry listy klientów <-> parametry adresu URL. Nazwy parametrów w URL są takie same jak w API,
 * więc link do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** Limity zgodne z walidacją `ClientController.getClients` (`@Size`); `type` i `sort` tylko skracamy z adresu URL. */
export const FILTER_LIMITS = {
  q: 100,
  city: 100,
  street: 100,
  type: 20,
  sort: 50,
} as const;

/** Pola panelu filtrów (bez wyszukiwarki `q` i sortowania `sort`, które mają własne kontrolki). */
export type PanelFilters = Omit<ClientListFilters, 'q' | 'sort'>;

/** Kolejność backendu, gdy parametr `sort` nie jest wysłany (`ClientService.DEFAULT_SORT`). */
export const DEFAULT_SORT = 'createdAt,desc';

function readText(params: URLSearchParams, key: string, maxLength: number): string | undefined {
  const value = params.get(key)?.trim();
  return value ? value.slice(0, maxLength) : undefined;
}

function readBoolean(params: URLSearchParams, key: string): boolean | undefined {
  const value = params.get(key);
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

/**
 * `type` i `sort` przekazujemy do API także z nieznaną wartością (np. ręcznie zmieniony link) - backend odpowiada
 * wtedy 400, a lista pokazuje przyczynę, zamiast po cichu wyświetlić innych klientów niż w adresie.
 */
export function parseClientFilters(params: URLSearchParams): ClientListFilters {
  return {
    q: readText(params, 'q', FILTER_LIMITS.q),
    type: readText(params, 'type', FILTER_LIMITS.type) as ClientType | undefined,
    active: readBoolean(params, 'active'),
    city: readText(params, 'city', FILTER_LIMITS.city),
    street: readText(params, 'street', FILTER_LIMITS.street),
    sort: readText(params, 'sort', FILTER_LIMITS.sort),
  };
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
export function compactFilters(filters: ClientListFilters): ClientListFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  ) as ClientListFilters;
}

/** Adres listy. Pierwsza strona jest pomijana, jak puste filtry. */
export function toSearchParams({ page, ...filters }: ClientListParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compactFilters(filters))) {
    params.set(key, String(value));
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}

export function countPanelFilters(filters: ClientListFilters): number {
  const { q: _q, sort: _sort, ...panel } = compactFilters(filters);
  return Object.keys(panel).length;
}

/** Czy lista jest zawężona (wyszukiwarka lub panel). Sortowanie nie zmienia zbioru wyników. */
export function hasAnyFilter(filters: ClientListFilters): boolean {
  return Boolean(filters.q) || countPanelFilters(filters) > 0;
}
