import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchDesigners } from '../api';
import { designerKeys } from '../queryKeys';
import type { DesignerListQuery } from '../types';

/** Lista projektantów z API. Przy zmianie wyszukiwania lub sortowania poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useDesigners(query: DesignerListQuery) {
  return useQuery({
    queryKey: designerKeys.list(query),
    queryFn: ({ signal }) => fetchDesigners(query, signal),
    placeholderData: keepPreviousData,
  });
}
