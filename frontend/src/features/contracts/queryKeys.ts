import type { ContractListParams } from './types';

/** Klucze React Query modułu Umowy - jedno miejsce, żeby unieważnianie cache było spójne. */
export const contractKeys = {
  all: ['contracts'] as const,
  lists: () => [...contractKeys.all, 'list'] as const,
  list: (params: ContractListParams) => [...contractKeys.lists(), params] as const,
  /** Komplet umów w danej kolejności - do filtra statusu w przeglądarce. */
  allInOrder: (sort: string | undefined) => [...contractKeys.lists(), 'all', sort ?? null] as const,
  details: () => [...contractKeys.all, 'detail'] as const,
  detail: (id: number) => [...contractKeys.details(), id] as const,
  client: (id: number) => [...contractKeys.all, 'client', id] as const,
  clientOptions: () => [...contractKeys.all, 'client-options'] as const,
  offer: (id: number) => [...contractKeys.all, 'offer', id] as const,
  project: (id: number) => [...contractKeys.all, 'project', id] as const,
};

/**
 * Prefiks cache modułu Oferty. Szczegóły oferty pokazują powiązaną umowę (jej status i datę podpisania),
 * więc po zmianie umowy dane ofert są oznaczane jako nieaktualne.
 */
export const OFFERS_QUERY_PREFIX = ['offers'] as const;
