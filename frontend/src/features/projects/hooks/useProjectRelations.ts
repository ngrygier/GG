import { useQuery } from '@tanstack/react-query';
import {
  fetchAllClients,
  fetchProjectClient,
  fetchProjectContract,
  fetchProjectOffer,
} from '../api';
import { projectKeys } from '../queryKeys';

/**
 * Powiązania projektu - `ProjectResponseDTO` zawiera tylko identyfikatory. Każde zapytanie jest wykonywane
 * wyłącznie z uprawnieniem do odczytu danego modułu (`enabled`), bo dostęp do projektów go nie gwarantuje
 * (np. pracownik produkcji ma `PROJECT_READ`, ale nie `CLIENT_READ`).
 */

/** Słownik klientów rzadko się zmienia - jedna lista na wiele widoków zamiast zapytania na każdy wiersz. */
const CLIENT_DIRECTORY_STALE_MS = 5 * 60_000;

/**
 * Wszyscy klienci (`GET /api/clients`, strony po 100) - nazwy klientów na liście projektów i pole wyboru.
 * Lista projektów zwraca tylko `clientId`, a API nie ma pobrania wielu klientów po id, więc jedno zapytanie
 * o słownik zastępuje osobne zapytanie dla każdego wiersza.
 */
export function useClientDirectory(enabled: boolean) {
  return useQuery({
    queryKey: projectKeys.clientDirectory(),
    queryFn: ({ signal }) => fetchAllClients(signal),
    staleTime: CLIENT_DIRECTORY_STALE_MS,
    enabled,
  });
}

export function useProjectClient(id: number, enabled: boolean) {
  return useQuery({
    queryKey: projectKeys.client(id),
    queryFn: ({ signal }) => fetchProjectClient(id, signal),
    enabled,
  });
}

/** Oferta projektu; `id === null` - projekt nie ma oferty. */
export function useProjectOffer(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: projectKeys.offer(id ?? 0),
    queryFn: ({ signal }) => fetchProjectOffer(id as number, signal),
    enabled: enabled && id !== null,
  });
}

/** Umowa projektu (wyszukiwana w komplecie umów); `data === null` - projekt nie ma umowy. */
export function useProjectContract(projectId: number, enabled: boolean) {
  return useQuery({
    queryKey: projectKeys.contract(projectId),
    queryFn: ({ signal }) => fetchProjectContract(projectId, signal),
    enabled,
  });
}
