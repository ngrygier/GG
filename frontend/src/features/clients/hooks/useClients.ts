import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchClients } from '../api';
import { clientKeys } from '../queryKeys';
import type { ClientListFilters } from '../types';

/** Lista klientów z API. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useClients(filters: ClientListFilters) {
  return useQuery({
    queryKey: clientKeys.list(filters),
    queryFn: ({ signal }) => fetchClients(filters, signal),
    placeholderData: keepPreviousData,
  });
}
