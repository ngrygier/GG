import { http } from '@/api/httpClient';
import type { Client, ClientCreateRequest, ClientListFilters, ClientUpdateRequest } from './types';

const CLIENTS_PATH = '/api/clients';

/**
 * `GET /api/clients` - wszyscy pasujący klienci z adresami (backend nie ma paginacji ani parametrów sortowania;
 * kolejność: najnowsi pierwsi). Wymaga uprawnienia `CLIENT_READ`.
 */
export function fetchClients(filters: ClientListFilters, signal?: AbortSignal): Promise<Client[]> {
  return http.get<Client[]>(CLIENTS_PATH, { query: { ...filters }, signal });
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
