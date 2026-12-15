import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchClient } from '../api';
import { clientKeys } from '../queryKeys';
import type { Client } from '../types';

/** Największa wartość `Integer` w Javie - id klienta w backendzie. */
const MAX_CLIENT_ID = 2_147_483_647;

/** Id z adresu `/clients/:id`; `null` dla wartości, które nie mogą być id klienta (bez zapytania do API). */
export function parseClientId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return id > 0 && id <= MAX_CLIENT_ID ? id : null;
}

/** Klient z już pobranej listy - profil po kliknięciu w wiersz wyświetla się od razu. */
function findInLists(queryClient: QueryClient, id: number) {
  for (const [queryKey, clients] of queryClient.getQueriesData<Client[]>({
    queryKey: clientKeys.lists(),
  })) {
    const client = clients?.find((candidate) => candidate.id === id);
    if (client) {
      return { client, updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt };
    }
  }
  return undefined;
}

/**
 * Szczegóły klienta z `GET /api/clients/{id}`. Dane z listy służą jako dane początkowe,
 * a zapytanie do API i tak odświeża je, gdy są nieaktualne (np. po odświeżeniu strony zawsze).
 */
export function useClient(id: number | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: clientKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchClient(id as number, signal),
    enabled: id !== null,
    initialData: () => (id === null ? undefined : findInLists(queryClient, id)?.client),
    initialDataUpdatedAt: () => (id === null ? undefined : findInLists(queryClient, id)?.updatedAt),
  });
}
