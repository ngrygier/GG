import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchEmployee } from '../api';
import { employeeKeys } from '../queryKeys';
import type { Employee } from '../types';

/** Pracownik z już pobranej listy - profil po kliknięciu w wiersz wyświetla się od razu. */
function findInLists(queryClient: QueryClient, id: number) {
  for (const [queryKey, employees] of queryClient.getQueriesData<Employee[]>({
    queryKey: employeeKeys.lists(),
  })) {
    const employee = employees?.find((candidate) => candidate.id === id);
    if (employee) {
      return { employee, updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt };
    }
  }
  return undefined;
}

/** Szczegóły z `GET /api/employees/{id}`; dane z listy służą jako początkowe, dopóki są aktualne. */
export function useEmployee(id: number | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: employeeKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchEmployee(id as number, signal),
    enabled: id !== null,
    initialData: () => (id === null ? undefined : findInLists(queryClient, id)?.employee),
    initialDataUpdatedAt: () => (id === null ? undefined : findInLists(queryClient, id)?.updatedAt),
  });
}
