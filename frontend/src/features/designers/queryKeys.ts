import type { DesignerListFilters } from './types';

/** Klucze React Query modułu Projektanci - jedno miejsce, żeby unieważnianie cache było spójne. */
export const designerKeys = {
  all: ['designers'] as const,
  lists: () => [...designerKeys.all, 'list'] as const,
  list: (filters: DesignerListFilters) => [...designerKeys.lists(), filters] as const,
  details: () => [...designerKeys.all, 'detail'] as const,
  detail: (id: number) => [...designerKeys.details(), id] as const,
};
