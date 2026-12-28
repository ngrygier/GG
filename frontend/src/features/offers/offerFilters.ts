import { parseEntityId } from '@/utils/entityId';
import { parseAmount } from './amount';
import { OFFER_STATUSES, type OfferListFilters, type OfferListParams } from './types';

/**
 * Filtry listy ofert <-> parametry adresu URL. Nazwy parametrów są takie same jak w API, więc link
 * do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** `@Size` parametru `q` w `OfferController`. */
export const SEARCH_MAX_LENGTH = 100;

/** Pola panelu filtrów (bez wyszukiwarki, która ma własną kontrolkę). */
export type PanelFilters = Omit<OfferListFilters, 'q'>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function readDate(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  return value && ISO_DATE.test(value) ? value : undefined;
}

function readAmount(params: URLSearchParams, key: string): number | undefined {
  return parseAmount(params.get(key) ?? '') ?? undefined;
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
    clientId: parseEntityId(params.get('clientId') ?? undefined) ?? undefined,
    status: OFFER_STATUSES.find((status) => status === params.get('status')),
    offerDateFrom: readDate(params, 'offerDateFrom'),
    offerDateTo: readDate(params, 'offerDateTo'),
    amountFrom: readAmount(params, 'amountFrom'),
    amountTo: readAmount(params, 'amountTo'),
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

export function countFilters(filters: OfferListFilters): number {
  return Object.keys(compactFilters(filters)).length;
}
