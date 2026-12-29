import { useMemo } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  deleteContract,
  fetchAllContracts,
  fetchContract,
  fetchContracts,
  toContractsPage,
  updateContract,
  updateContractStatus,
} from '../api';
import { contractKeys, OFFERS_QUERY_PREFIX } from '../queryKeys';
import type { Contract, ContractListView, ContractRequest, ContractStatusRequest } from '../types';

/**
 * Strona listy umów.
 * - Bez filtra statusu: strona z API (`page`, `size`, `sort`).
 * - Z filtrem statusu: `GET /api/contracts` nie filtruje po statusie, więc pobierany jest komplet umów
 *   (kolejne strony w kolejności `sort`), filtrowany i dzielony na strony w przeglądarce. Wyniki obejmują
 *   wszystkie umowy, a nie tylko jedną stronę API.
 * Przy zmianie strony, kolejności lub filtra poprzednie wyniki zostają widoczne do czasu odpowiedzi.
 */
export function useContractList({ page, sort, status }: ContractListView) {
  const pageQuery = useQuery({
    queryKey: contractKeys.list({ page, sort }),
    queryFn: ({ signal }) => fetchContracts({ page, sort }, signal),
    placeholderData: keepPreviousData,
    enabled: status === undefined,
  });
  const allQuery = useQuery({
    queryKey: contractKeys.allInOrder(sort),
    queryFn: ({ signal }) => fetchAllContracts(sort, signal),
    placeholderData: keepPreviousData,
    enabled: status !== undefined,
  });

  const allContracts = allQuery.data;
  const filteredPage = useMemo(
    () =>
      allContracts && status
        ? toContractsPage(
            allContracts.filter((contract) => contract.status === status),
            page,
          )
        : undefined,
    [allContracts, status, page],
  );

  const query = status === undefined ? pageQuery : allQuery;
  return {
    data: status === undefined ? pageQuery.data : filteredPage,
    error: query.error,
    isPending: query.isPending,
    isPlaceholderData: query.isPlaceholderData,
    refetch: query.refetch,
  };
}

export function useContract(id: number | null) {
  return useQuery({
    queryKey: contractKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchContract(id as number, signal),
    enabled: id !== null,
  });
}

/** Zapisana umowa trafia do cache szczegółów; listy umów i dane ofert (powiązana umowa) są odświeżane. */
function storeContract(queryClient: QueryClient, contract: Contract): void {
  queryClient.setQueryData(contractKeys.detail(contract.id), contract);
  void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: OFFERS_QUERY_PREFIX });
}

export function useUpdateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ContractRequest }) =>
      updateContract(id, request),
    onSuccess: (contract) => storeContract(queryClient, contract),
  });
}

/** Zmiana statusu (`PATCH`) - numer, klient, wartość i projekt zostają bez zmian. */
export function useUpdateContractStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ContractStatusRequest }) =>
      updateContractStatus(id, request),
    onSuccess: (contract) => storeContract(queryClient, contract),
  });
}

/**
 * Usunięcie umowy. Listy znikają z cache, żeby nie mignęła na nich usunięta umowa; szczegóły są tylko
 * oznaczane jako nieaktualne, bo otwarta jeszcze strona wysłałaby zapytanie kończące się 404.
 */
export function useDeleteContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteContract,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: contractKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: contractKeys.detail(id),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({ queryKey: OFFERS_QUERY_PREFIX });
    },
  });
}
