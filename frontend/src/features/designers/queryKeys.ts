import type { DesignerListQuery } from './types';

/** Klucze React Query modułu Projektanci - jedno miejsce, żeby unieważnianie cache było spójne. */
export const designerKeys = {
  all: ['designers'] as const,
  lists: () => [...designerKeys.all, 'list'] as const,
  list: (query: DesignerListQuery) => [...designerKeys.lists(), query] as const,
  details: () => [...designerKeys.all, 'detail'] as const,
  detail: (id: number) => [...designerKeys.details(), id] as const,
};
