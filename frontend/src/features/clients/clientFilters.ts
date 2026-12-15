import type { ClientListFilters } from './types';

/**
 * Filtry listy klientów <-> parametry adresu URL. Nazwy parametrów w URL są takie same jak w API,
 * więc link do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** Limity zgodne z walidacją `ClientController.getClients` (`@Size`). */
export const FILTER_LIMITS = {
  q: 100,
  city: 100,
  street: 100,
  postalCode: 10,
} as const;

/** Pola panelu filtrów (bez wyszukiwarki `q`, która ma własne pole). */
export type PanelFilters = Omit<ClientListFilters, 'q'>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function readText(params: URLSearchParams, key: string, maxLength: number): string | undefined {
  const value = params.get(key)?.trim();
  return value ? value.slice(0, maxLength) : undefined;
}

function readDate(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  return value && ISO_DATE.test(value) ? value : undefined;
}

function readBoolean(params: URLSearchParams, key: string): boolean | undefined {
  const value = params.get(key);
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

export function parseClientFilters(params: URLSearchParams): ClientListFilters {
  return {
    q: readText(params, 'q', FILTER_LIMITS.q),
    active: readBoolean(params, 'active'),
    city: readText(params, 'city', FILTER_LIMITS.city),
    street: readText(params, 'street', FILTER_LIMITS.street),
    postalCode: readText(params, 'postalCode', FILTER_LIMITS.postalCode),
    createdFrom: readDate(params, 'createdFrom'),
    createdTo: readDate(params, 'createdTo'),
  };
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
export function compactFilters(filters: ClientListFilters): ClientListFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  ) as ClientListFilters;
}

export function toSearchParams(filters: ClientListFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compactFilters(filters))) {
    params.set(key, String(value));
  }
  return params;
}

export function countPanelFilters(filters: ClientListFilters): number {
  const { q: _q, ...panel } = compactFilters(filters);
  return Object.keys(panel).length;
}

export function hasAnyFilter(filters: ClientListFilters): boolean {
  return Object.keys(compactFilters(filters)).length > 0;
}

/**
 * Walidacja panelu przed wysłaniem - te same reguły, które backend egzekwuje odpowiedzią 400
 * (`ClientService.validateCreatedRange`). Zwraca komunikaty dla pól.
 */
export function validatePanelFilters(
  filters: PanelFilters,
): Partial<Record<keyof PanelFilters, string>> {
  const errors: Partial<Record<keyof PanelFilters, string>> = {};
  if (filters.createdFrom && filters.createdTo && filters.createdFrom > filters.createdTo) {
    errors.createdTo = 'Data końcowa nie może być wcześniejsza niż początkowa.';
  }
  return errors;
}
