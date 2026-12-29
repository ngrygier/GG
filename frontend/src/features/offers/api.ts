import { http, requestBlob } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  ContractFromOfferRequest,
  Offer,
  OfferAttachment,
  OfferAuthor,
  OfferClient,
  OfferContract,
  OfferListParams,
  OfferRequest,
  OfferStatusRequest,
} from './types';

const OFFERS_PATH = '/api/offers';
const CLIENTS_PATH = '/api/clients';
const EMPLOYEES_PATH = '/api/employees';
const CONTRACTS_PATH = '/api/contracts';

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

/**
 * `PATCH /api/offers/{id}/status` - zmienia tylko status; daty (w tym deadline) zostają bez zmian.
 * Wymaga `OFFER_UPDATE`.
 */
export function updateOfferStatus(id: number, request: OfferStatusRequest): Promise<Offer> {
  return http.patch<Offer>(`${OFFERS_PATH}/${id}/status`, request);
}

/** `DELETE /api/offers/{id}` - 204; 409, gdy oferta jest powiązana z projektem lub umową. Wymaga roli `OWNER`. */
export function deleteOffer(id: number): Promise<void> {
  return http.delete<void>(`${OFFERS_PATH}/${id}`);
}

/** `GET /api/clients/{id}` - dane klienta, których nie ma w odpowiedzi oferty. Wymaga `CLIENT_READ`. */
export function fetchOfferClient(id: number, signal?: AbortSignal): Promise<OfferClient> {
  return http.get<OfferClient>(`${CLIENTS_PATH}/${id}`, { signal });
}

/** Wszystkie strony listy z API (po {@link MAX_PAGE_SIZE}) - do pól wyboru i wyszukiwania powiązań. */
async function fetchAllPages<T>(
  path: string,
  sort: string | undefined,
  signal?: AbortSignal,
): Promise<T[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<T>>(path, { query: { sort, page, size: MAX_PAGE_SIZE }, signal });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/** Wszyscy klienci alfabetycznie (`GET /api/clients`, kolejne strony) - do pól wyboru. */
export function fetchAllClients(signal?: AbortSignal): Promise<OfferClient[]> {
  return fetchAllPages<OfferClient>(CLIENTS_PATH, 'sortName,asc', signal);
}

/** `GET /api/employees/{id}` - autor oferty. Wymaga `EMPLOYEE_READ`. */
export function fetchOfferAuthor(id: number, signal?: AbortSignal): Promise<OfferAuthor> {
  return http.get<OfferAuthor>(`${EMPLOYEES_PATH}/${id}`, { signal });
}

/** `GET /api/offers/{id}/attachments` - lista bez treści plików. Wymaga `OFFER_READ`. */
export function fetchOfferAttachments(
  offerId: number,
  signal?: AbortSignal,
): Promise<OfferAttachment[]> {
  return http.get<OfferAttachment[]>(`${OFFERS_PATH}/${offerId}/attachments`, { signal });
}

/** `GET /api/offers/{id}/attachments/{attachmentId}` - treść pliku. Wymaga `OFFER_READ`. */
export function fetchOfferAttachmentFile(offerId: number, attachmentId: number): Promise<Blob> {
  return requestBlob(`${OFFERS_PATH}/${offerId}/attachments/${attachmentId}`);
}

/**
 * `POST /api/offers/{id}/attachments` - jeden plik w polu `file` (`multipart/form-data`). Backend przyjmuje
 * PDF, JPG i PNG (400 dla innych), do 10 MB (413). Wymaga `OFFER_UPDATE`.
 */
export function uploadOfferAttachment(offerId: number, file: File): Promise<OfferAttachment> {
  const body = new FormData();
  body.append('file', file);
  return http.post<OfferAttachment>(`${OFFERS_PATH}/${offerId}/attachments`, body);
}

/** `DELETE /api/offers/{id}/attachments/{attachmentId}` - 204. Wymaga `OFFER_UPDATE`. */
export function deleteOfferAttachment(offerId: number, attachmentId: number): Promise<void> {
  return http.delete<void>(`${OFFERS_PATH}/${offerId}/attachments/${attachmentId}`);
}

/**
 * Umowa utworzona z oferty. `GET /api/contracts` nie ma filtra po ofercie, więc przeglądamy wszystkie strony
 * i szukamy `offerId` (z jednej oferty powstaje najwyżej jedna umowa). Wymaga `CONTRACT_READ`.
 */
export async function fetchOfferContract(
  offerId: number,
  signal?: AbortSignal,
): Promise<OfferContract | null> {
  const contracts = await fetchAllPages<OfferContract>(CONTRACTS_PATH, undefined, signal);
  return contracts.find((contract) => contract.offerId === offerId) ?? null;
}

/**
 * `POST /api/contracts/from-offer/{offerId}` - szkic umowy z klientem i kwotą oferty. 409, gdy oferta nie jest
 * zaakceptowana, ma już umowę albo numer umowy jest zajęty. Wymaga `CONTRACT_CREATE`.
 */
export function createContractFromOffer(
  offerId: number,
  request: ContractFromOfferRequest,
): Promise<OfferContract> {
  return http.post<OfferContract>(`${CONTRACTS_PATH}/from-offer/${offerId}`, request);
}
