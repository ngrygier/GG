import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  Client,
  ClientAddress,
  ClientAddressRequest,
  ClientCreateRequest,
  ClientListParams,
  ClientUpdateRequest,
} from './types';

const CLIENTS_PATH = '/api/clients';

/** Stała liczba klientów na stronie listy. */
export const CLIENTS_PAGE_SIZE = 10;

/**
 * `GET /api/clients` - jedna strona pasujących klientów z adresami, w kolejności z `params.sort` (domyślnie najnowsi
 * pierwsi). Filtrowanie, sortowanie i podział na strony wykonuje backend. Wymaga uprawnienia `CLIENT_READ`.
 */
export function fetchClients(
  params: ClientListParams,
  signal?: AbortSignal,
): Promise<PageResponse<Client>> {
  return http.get<PageResponse<Client>>(CLIENTS_PATH, {
    query: { ...params, size: CLIENTS_PAGE_SIZE },
    signal,
  });
}

/** `GET /api/clients/{id}` - szczegóły klienta z adresami; 404, gdy klient nie istnieje. */
export function fetchClient(id: number, signal?: AbortSignal): Promise<Client> {
  return http.get<Client>(`${CLIENTS_PATH}/${id}`, { signal });
}

/**
 * `POST /api/clients` - nowy klient razem z adresami (jedna transakcja w backendzie).
 * 201 z utworzonym klientem; 400 z błędami pól w `ApiError.fieldErrors`. Wymaga `CLIENT_CREATE`.
 */
export function createClient(request: ClientCreateRequest): Promise<Client> {
  return http.post<Client>(CLIENTS_PATH, request);
}

/** `PUT /api/clients/{id}` - pełne dane klienta (bez adresów). 200 z klientem; 404, 400. Wymaga `CLIENT_UPDATE`. */
export function updateClient(id: number, request: ClientUpdateRequest): Promise<Client> {
  return http.put<Client>(`${CLIENTS_PATH}/${id}`, request);
}

/**
 * `DELETE /api/clients/{id}` - usuwa klienta razem z adresami. 204; 409, gdy klient ma powiązane oferty,
 * projekty lub prowizje projektantów; 404, gdy już nie istnieje. Wymaga `CLIENT_DELETE`.
 */
export function deleteClient(id: number): Promise<void> {
  return http.delete<void>(`${CLIENTS_PATH}/${id}`);
}

/**
 * Adresy istniejącego klienta. Odczyt jest w `Client.addresses`, zmiany wymagają `CLIENT_UPDATE`.
 * 404, gdy klient nie istnieje albo adres nie należy do niego.
 */
function addressesPath(clientId: number): string {
  return `${CLIENTS_PATH}/${clientId}/addresses`;
}

/** `POST /api/clients/{id}/addresses` - 201 z adresem; 400 z błędami pól; 409 po przekroczeniu limitu 10 adresów. */
export function createClientAddress(
  clientId: number,
  request: ClientAddressRequest,
): Promise<ClientAddress> {
  return http.post<ClientAddress>(addressesPath(clientId), request);
}

/** `PUT /api/clients/{id}/addresses/{addressId}` - zastępuje cały adres (bez `label` nazwa zostałaby usunięta). */
export function updateClientAddress(
  clientId: number,
  addressId: number,
  request: ClientAddressRequest,
): Promise<ClientAddress> {
  return http.put<ClientAddress>(`${addressesPath(clientId)}/${addressId}`, request);
}

/** `DELETE /api/clients/{id}/addresses/{addressId}` - 204. */
export function deleteClientAddress(clientId: number, addressId: number): Promise<void> {
  return http.delete<void>(`${addressesPath(clientId)}/${addressId}`);
}
