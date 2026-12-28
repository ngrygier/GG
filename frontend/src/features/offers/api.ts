import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type { Offer, OfferAuthor, OfferClient, OfferListParams, OfferRequest } from './types';

const OFFERS_PATH = '/api/offers';
const CLIENTS_PATH = '/api/clients';
const EMPLOYEES_PATH = '/api/employees';

/** Stała liczba ofert na stronie listy. */
export const OFFERS_PAGE_SIZE = 10;

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

/** `GET /api/offers` - jedna strona ofert, najnowsze (`offerDate`) pierwsze. Wymaga `OFFER_READ`. */
export function fetchOffers(
  params: OfferListParams,
  signal?: AbortSignal,
): Promise<PageResponse<Offer>> {
  return http.get<PageResponse<Offer>>(OFFERS_PATH, {
    query: { ...params, size: OFFERS_PAGE_SIZE },
    signal,
  });
}

/** `GET /api/offers/{id}` - 404, gdy oferta nie istnieje. Wymaga `OFFER_READ`. */
export function fetchOffer(id: number, signal?: AbortSignal): Promise<Offer> {
  return http.get<Offer>(`${OFFERS_PATH}/${id}`, { signal });
}

/**
 * `POST /api/offers` - 400 z błędami pól, 404 dla nieistniejącego klienta, 409 dla zajętego numeru,
 * 403 także dla konta bez profilu pracownika. Wymaga `OFFER_CREATE`.
 */
export function createOffer(request: OfferRequest): Promise<Offer> {
  return http.post<Offer>(OFFERS_PATH, request);
}

/** `PUT /api/offers/{id}` - pełne dane oferty razem ze statusem. Wymaga `OFFER_UPDATE`. */
export function updateOffer(id: number, request: OfferRequest): Promise<Offer> {
  return http.put<Offer>(`${OFFERS_PATH}/${id}`, request);
}

/** `DELETE /api/offers/{id}` - 204; 409, gdy oferta jest powiązana z projektem. Wymaga roli `OWNER`. */
export function deleteOffer(id: number): Promise<void> {
  return http.delete<void>(`${OFFERS_PATH}/${id}`);
}

/** `GET /api/clients/{id}` - dane klienta, których nie ma w odpowiedzi oferty. Wymaga `CLIENT_READ`. */
export function fetchOfferClient(id: number, signal?: AbortSignal): Promise<OfferClient> {
  return http.get<OfferClient>(`${CLIENTS_PATH}/${id}`, { signal });
}

/** Wszyscy klienci alfabetycznie (`GET /api/clients`, kolejne strony) - do pól wyboru. */
export async function fetchAllClients(signal?: AbortSignal): Promise<OfferClient[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<OfferClient>>(CLIENTS_PATH, {
      query: { sort: 'sortName,asc', page, size: MAX_PAGE_SIZE },
      signal,
    });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/** `GET /api/employees/{id}` - autor oferty. Wymaga `EMPLOYEE_READ`. */
export function fetchOfferAuthor(id: number, signal?: AbortSignal): Promise<OfferAuthor> {
  return http.get<OfferAuthor>(`${EMPLOYEES_PATH}/${id}`, { signal });
}
