import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type { Client, ClientCreateRequest, ClientListFilters, ClientUpdateRequest } from './types';

const CLIENTS_PATH = '/api/clients';

/** Maksymalny rozmiar strony w backendzie (`PageRequests`). */
const MAX_PAGE_SIZE = 100;

/**
 * `GET /api/clients` - pasujący klienci z adresami (kolejność: najnowsi pierwsi). Wymaga uprawnienia `CLIENT_READ`.
 * Backend zwraca jedną stronę (`PageResponse`); lista nie ma jeszcze przycisków stron, więc pobieramy pierwszą
 * stronę w maksymalnym rozmiarze i zwracamy samą listę. Filtry działają w backendzie na wszystkich klientach.
 * TODO: obsługa stron na liście klientów - wtedy zwracać całe `PageResponse` i zdjąć limit 100.
 */
export async function fetchClients(filters: ClientListFilters, signal?: AbortSignal): Promise<Client[]> {
  const page = await http.get<PageResponse<Client>>(CLIENTS_PATH, {
    query: { ...filters, size: MAX_PAGE_SIZE },
    signal,
  });
  return page.content;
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
