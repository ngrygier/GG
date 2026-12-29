import { useQuery } from '@tanstack/react-query';
import {
  fetchAllClients,
  fetchContractClient,
  fetchContractOffer,
  fetchContractProject,
} from '../api';
import { toClientOptions } from '../format';
import { contractKeys } from '../queryKeys';

/**
 * Powiązania umowy - `ContractResponseDTO` zawiera tylko identyfikatory. Każde zapytanie jest wykonywane
 * wyłącznie z uprawnieniem do odczytu danego modułu (`enabled`), bo dostęp do umów go nie gwarantuje.
 */

export function useContractClient(id: number, enabled: boolean) {
  return useQuery({
    queryKey: contractKeys.client(id),
    queryFn: ({ signal }) => fetchContractClient(id, signal),
    enabled,
  });
}

/** Klienci do pola wyboru w edycji umowy, która nie pochodzi z oferty. */
export function useClientOptions(enabled: boolean) {
  return useQuery({
    queryKey: contractKeys.clientOptions(),
    queryFn: ({ signal }) => fetchAllClients(signal),
    select: toClientOptions,
    enabled,
  });
}

/** Oferta źródłowa; `id === null` - umowa nie pochodzi z oferty. */
export function useContractOffer(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: contractKeys.offer(id ?? 0),
    queryFn: ({ signal }) => fetchContractOffer(id as number, signal),
    enabled: enabled && id !== null,
  });
}

/** Projekt powiązany z umową; `id === null` - umowa nie ma projektu. */
export function useContractProject(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: contractKeys.project(id ?? 0),
    queryFn: ({ signal }) => fetchContractProject(id as number, signal),
    enabled: enabled && id !== null,
  });
}
