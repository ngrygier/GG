import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchClients } from '../api';
import { clientKeys } from '../queryKeys';
import type { ClientListParams } from '../types';

/** Strona listy klientów z API. Przy zmianie strony lub filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useClients(params: ClientListParams) {
  return useQuery({
    queryKey: clientKeys.list(params),
    queryFn: ({ signal }) => fetchClients(params, signal),
    placeholderData: keepPreviousData,
  });
}
