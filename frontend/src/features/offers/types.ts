import type { PageParams } from '@/api/types';

/**
 * Typy modułu Oferty - 1:1 z DTO backendu (`pl.gg.crm.dto.offer`). Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.OfferStatus` */
export const OFFER_STATUSES = ['NEW', 'SENT', 'ACCEPTED', 'REJECTED'] as const;

export type OfferStatus = (typeof OFFER_STATUSES)[number];

/** `OfferResponseDTO` - ten sam kształt w liście i szczegółach. Klient i autor są zwracani tylko jako id. */
export interface Offer {
  id: number;
  clientId: number;
  /** `null`, gdy pracownik, który utworzył ofertę, został usunięty. */
  createdById: number | null;
  offerNumber: string;
  /** `LocalDate`, `yyyy-MM-dd`. */
  offerDate: string;
  /** `LocalDate`, `yyyy-MM-dd`. */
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

/** Parametry `GET /api/offers` używane przez frontend. Granice dat i kwot włącznie. */
export interface OfferListFilters {
  /** Numer, opis oferty albo nazwa klienta (max 100 znaków). */
  q?: string;
  clientId?: number;
  status?: OfferStatus;
  offerDateFrom?: string;
  offerDateTo?: string;
  amountFrom?: number;
  amountTo?: number;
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
