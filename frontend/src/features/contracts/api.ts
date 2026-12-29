import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  Contract,
  ContractClient,
  ContractListParams,
  ContractOffer,
  ContractProject,
  ContractRequest,
  ContractSort,
  ContractStatusRequest,
} from './types';

const CONTRACTS_PATH = '/api/contracts';
const CLIENTS_PATH = '/api/clients';
const OFFERS_PATH = '/api/offers';
const PROJECTS_PATH = '/api/projects';

/** Stała liczba umów na stronie listy. */
export const CONTRACTS_PAGE_SIZE = 10;

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

/**
 * `GET /api/contracts` - jedna strona umów. Backend nie obsługuje wyszukiwania ani filtrów (klient, status,
 * oferta) - tylko `page`, `size` i `sort`. Wymaga `CONTRACT_READ`.
 */
export function fetchContracts(
  params: ContractListParams,
  signal?: AbortSignal,
): Promise<PageResponse<Contract>> {
  return http.get<PageResponse<Contract>>(CONTRACTS_PATH, {
    query: { ...params, size: CONTRACTS_PAGE_SIZE },
    signal,
  });
}

/**
 * Wszystkie umowy w kolejności `sort` (`GET /api/contracts`, kolejne strony po {@link MAX_PAGE_SIZE}).
 * Potrzebne do filtra statusu, którego backend nie obsługuje - filtr na jednej stronie API dawałby niepełne
 * wyniki. Wymaga `CONTRACT_READ`.
 */
export async function fetchAllContracts(
  sort: ContractSort | undefined,
  signal?: AbortSignal,
): Promise<Contract[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<Contract>>(CONTRACTS_PATH, {
      query: { sort, page, size: MAX_PAGE_SIZE },
      signal,
    });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/** Strona listy w formacie `PageResponse` wycięta z kompletu umów (filtr statusu w przeglądarce). */
export function toContractsPage(
  contracts: readonly Contract[],
  page: number,
): PageResponse<Contract> {
  const size = CONTRACTS_PAGE_SIZE;
  const totalPages = Math.ceil(contracts.length / size);
  return {
    content: contracts.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: contracts.length,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
    hasNext: page < totalPages - 1,
    hasPrevious: page > 0,
  };
}

/** `GET /api/contracts/{id}` - 404, gdy umowa nie istnieje. Wymaga `CONTRACT_READ`. */
export function fetchContract(id: number, signal?: AbortSignal): Promise<Contract> {
  return http.get<Contract>(`${CONTRACTS_PATH}/${id}`, { signal });
}

/**
 * `PUT /api/contracts/{id}` - pełny stan umowy. 400 przy zmianie klienta umowy z oferty i przy niezgodnej
 * dacie podpisania, 409 dla zajętego numeru. Wymaga `CONTRACT_UPDATE`.
 */
export function updateContract(id: number, request: ContractRequest): Promise<Contract> {
  return http.put<Contract>(`${CONTRACTS_PATH}/${id}`, request);
}

/**
 * `PATCH /api/contracts/{id}/status` - status i data podpisania (wymagana dla `SIGNED`, czyszczona dla
 * pozostałych). Wymaga `CONTRACT_UPDATE`.
 */
export function updateContractStatus(
  id: number,
  request: ContractStatusRequest,
): Promise<Contract> {
  return http.patch<Contract>(`${CONTRACTS_PATH}/${id}/status`, request);
}

/** `DELETE /api/contracts/{id}` - 204; 409 dla podpisanej umowy. Wymaga `CONTRACT_DELETE` (OWNER). */
export function deleteContract(id: number): Promise<void> {
  return http.delete<void>(`${CONTRACTS_PATH}/${id}`);
}

/** `GET /api/clients/{id}` - klient umowy. Wymaga `CLIENT_READ`. */
export function fetchContractClient(id: number, signal?: AbortSignal): Promise<ContractClient> {
  return http.get<ContractClient>(`${CLIENTS_PATH}/${id}`, { signal });
}

/** Wszyscy klienci alfabetycznie (`GET /api/clients`, kolejne strony) - do pola wyboru. */
export async function fetchAllClients(signal?: AbortSignal): Promise<ContractClient[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<ContractClient>>(CLIENTS_PATH, {
      query: { sort: 'sortName,asc', page, size: MAX_PAGE_SIZE },
      signal,
    });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/** `GET /api/offers/{id}` - oferta źródłowa umowy. Wymaga `OFFER_READ`. */
export function fetchContractOffer(id: number, signal?: AbortSignal): Promise<ContractOffer> {
  return http.get<ContractOffer>(`${OFFERS_PATH}/${id}`, { signal });
}

/** `GET /api/projects/{id}` - projekt powiązany z umową. Wymaga `PROJECT_READ`. */
export function fetchContractProject(id: number, signal?: AbortSignal): Promise<ContractProject> {
  return http.get<ContractProject>(`${PROJECTS_PATH}/${id}`, { signal });
}
