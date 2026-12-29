import type { PageParams } from '@/api/types';

/**
 * Typy modułu Oferty - 1:1 z DTO backendu (`pl.gg.crm.dto.offer`, `pl.gg.crm.dto.contract`).
 * Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.OfferStatus` (migracja V18: dawny `NEW` to `DRAFT`). */
export const OFFER_STATUSES = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'] as const;

export type OfferStatus = (typeof OFFER_STATUSES)[number];

/** `OfferResponseDTO` - ten sam kształt w liście i szczegółach. Klient i autor są zwracani tylko jako id. */
export interface Offer {
  id: number;
  clientId: number;
  /** `null`, gdy pracownik, który utworzył ofertę, został usunięty. */
  createdById: number | null;
  offerNumber: string;
  /** Data złożenia, `LocalDate`, `yyyy-MM-dd`. */
  offerDate: string;
  /** Deadline (w backendzie `validUntil`), `LocalDate`, `yyyy-MM-dd`. Ustawiany ręcznie. */
  validUntil: string;
  totalAmount: number;
  status: OfferStatus;
  description: string | null;
}

/**
 * `OfferRequestDTO` - body `POST` i `PUT`. PUT zastępuje cały stan oferty, pusty opis oznacza jego wyczyszczenie.
 * Autora ustala backend na podstawie tokenu.
 */
export interface OfferRequest {
  clientId: number;
  offerNumber: string;
  offerDate: string;
  validUntil: string;
  totalAmount: number;
  status: OfferStatus;
  description: string | null;
}

/** `OfferStatusRequestDTO` - body `PATCH /api/offers/{id}/status`. */
export interface OfferStatusRequest {
  status: OfferStatus;
}

/**
 * Wartości `sort` listy ofert - pola z `OfferService.SORTABLE_FIELDS` (`offerDate`, `validUntil`).
 * `offerDate,desc` to domyślna kolejność backendu (`OfferService.DEFAULT_SORT`), więc nie trafia do adresu.
 */
export const OFFER_SORTS = [
  'offerDate,desc',
  'offerDate,asc',
  'validUntil,asc',
  'validUntil,desc',
] as const;

export type OfferSort = (typeof OFFER_SORTS)[number];

/**
 * Parametry `GET /api/offers` używane przez frontend (granice dat włącznie). Filtrów klienta, autora i kwoty,
 * które backend też obsługuje, lista nie używa.
 */
export interface OfferListFilters {
  /** Numer, opis oferty albo nazwa klienta (max 100 znaków). */
  q?: string;
  status?: OfferStatus;
  offerDateFrom?: string;
  offerDateTo?: string;
  sort?: OfferSort;
}

export type OfferListParams = OfferListFilters & Required<Pick<PageParams, 'page'>>;

/** Używane pola `ClientResponseDTO`. */
export interface OfferClient {
  id: number;
  /** Nazwa firmy albo "Imię Nazwisko". */
  displayName: string;
  email: string;
  phoneNumber: string;
}

/** Używane pola `EmployeeResponseDTO`. */
export interface OfferAuthor {
  id: number;
  firstName: string;
  lastName: string;
}

/** `OfferAttachmentResponseDTO` - załącznik bez treści pliku. */
export interface OfferAttachment {
  id: number;
  fileName: string;
  /** Typ rozpoznany przez backend z zawartości: `application/pdf`, `image/jpeg` albo `image/png`. */
  contentType: string;
  /** Rozmiar w bajtach. */
  fileSize: number;
  /** `Instant`, ISO-8601. */
  createdAt: string;
}

/** `pl.gg.crm.enums.ContractStatus`. */
export type ContractStatus = 'DRAFT' | 'SENT' | 'SIGNED';

/** Używane pola `ContractResponseDTO`. */
export interface OfferContract {
  id: number;
  clientId: number;
  /** `null`, gdy umowa powstała niezależnie od oferty. */
  offerId: number | null;
  contractNumber: string;
  signedDate: string | null;
  contractValue: number;
  status: ContractStatus;
}

/** `ContractFromOfferRequestDTO` - klient i kwota pochodzą z oferty. */
export interface ContractFromOfferRequest {
  contractNumber: string;
}
