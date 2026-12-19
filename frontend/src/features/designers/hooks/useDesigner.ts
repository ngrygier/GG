import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchDesigner } from '../api';
import { designerKeys } from '../queryKeys';
import type { Designer } from '../types';

/** Największa wartość `Integer` w Javie - id projektanta w backendzie. */
const MAX_DESIGNER_ID = 2_147_483_647;

/** Id z adresu `/designers/:id`; `null` dla wartości, które nie mogą być id projektanta (bez zapytania do API). */
export function parseDesignerId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return id > 0 && id <= MAX_DESIGNER_ID ? id : null;
}

/** Projektant z już pobranej listy - profil po kliknięciu w wiersz wyświetla się od razu. */
function findInLists(queryClient: QueryClient, id: number) {
  for (const [queryKey, designers] of queryClient.getQueriesData<Designer[]>({
    queryKey: designerKeys.lists(),
  })) {
    const designer = designers?.find((candidate) => candidate.id === id);
    if (designer) {
      return { designer, updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt };
    }
  }
  return undefined;
}

interface UseDesignerOptions {
  /** `true` pobiera dane przy każdym otwarciu widoku, nawet gdy cache jest jeszcze świeży (np. przed edycją). */
  alwaysRefetch?: boolean;
}

/**
 * Szczegóły projektanta z `GET /api/designers/{id}`. Dane z listy służą jako dane początkowe,
 * a zapytanie do API i tak odświeża je, gdy są nieaktualne (np. po odświeżeniu strony zawsze).
 */
export function useDesigner(id: number | null, { alwaysRefetch = false }: UseDesignerOptions = {}) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: designerKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchDesigner(id as number, signal),
    enabled: id !== null,
    refetchOnMount: alwaysRefetch ? 'always' : true,
    initialData: () => (id === null ? undefined : findInLists(queryClient, id)?.designer),
    initialDataUpdatedAt: () => (id === null ? undefined : findInLists(queryClient, id)?.updatedAt),
  });
}
