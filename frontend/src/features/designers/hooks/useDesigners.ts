import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchDesigners } from '../api';
import { designerKeys } from '../queryKeys';
import type { DesignerListFilters } from '../types';

/** Lista projektantów z API. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useDesigners(filters: DesignerListFilters) {
  return useQuery({
    queryKey: designerKeys.list(filters),
    queryFn: ({ signal }) => fetchDesigners(filters, signal),
    placeholderData: keepPreviousData,
  });
}
