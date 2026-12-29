import type { OfferListParams } from './types';

/** Klucze React Query modułu Oferty - jedno miejsce, żeby unieważnianie cache było spójne. */
export const offerKeys = {
  all: ['offers'] as const,
  lists: () => [...offerKeys.all, 'list'] as const,
  list: (params: OfferListParams) => [...offerKeys.lists(), params] as const,
  details: () => [...offerKeys.all, 'detail'] as const,
  detail: (id: number) => [...offerKeys.details(), id] as const,
  client: (id: number) => [...offerKeys.all, 'client', id] as const,
  clientOptions: () => [...offerKeys.all, 'client-options'] as const,
  author: (id: number) => [...offerKeys.all, 'author', id] as const,
  attachments: (id: number) => [...offerKeys.detail(id), 'attachments'] as const,
  contract: (id: number) => [...offerKeys.detail(id), 'contract'] as const,
};
