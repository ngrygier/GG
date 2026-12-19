/**
 * Typy modułu Projektanci - 1:1 z DTO backendu (`pl.gg.crm.dto.designer`). Bez pól, których backend nie zwraca.
 */

/** `DesignerResponseDTO` - ten sam kształt w liście i szczegółach. */
export interface Designer {
  id: number;
  /** Imię i nazwisko osoby; w firmie opcjonalna osoba kontaktowa. */
  firstName: string | null;
  lastName: string | null;
  /** Nazwa studia projektowego; `null` = osoba fizyczna. */
  companyName: string | null;
  /** Nazwa firmy albo "Imię Nazwisko" - gotowa etykieta z backendu. */
  displayName: string;
  /** Znormalizowany przez backend: opcjonalny `+` i cyfry, np. `500123456`. */
  phoneNumber: string;
  email: string;
  note: string | null;
}

/** Rodzaj projektanta. Backend go nie zapisuje - firma to projektant z uzupełnionym `companyName`. */
export const DESIGNER_KINDS = ['INDIVIDUAL', 'COMPANY'] as const;
export type DesignerKind = (typeof DESIGNER_KINDS)[number];

/** Parametry listy obsługiwane przez backend (`DesignerController`). */
export interface DesignerListQuery {
  /** Fragment imienia, nazwiska, nazwy firmy, e-maila lub telefonu (max 100). */
  q?: string;
  /** Kolejność listy; brak = domyślna kolejność backendu (najnowsi pierwsi). */
  sort?: DesignerSort;
}

/** Wszystkie parametry listy projektantów. */
export interface DesignerListFilters extends DesignerListQuery {
  /** Rodzaj projektanta; brak = wszyscy. Backend nie ma takiego parametru - zob. `filterByKind` w `api.ts`. */
  type?: DesignerKind;
}

/**
 * Wartości `sort` z `DesignerService.SORTABLE_FIELDS`. `lastName` to kolejność alfabetyczna wspólna dla firm
 * (po nazwie) i osób (po nazwisku i imieniu).
 */
export const DESIGNER_SORTS = ['lastName,asc', 'lastName,desc', 'id,desc', 'id,asc'] as const;
export type DesignerSort = (typeof DESIGNER_SORTS)[number];

/**
 * `DesignerCreateRequestDTO` i `DesignerUpdateRequestDTO` - identyczne pola. Wymagane: `companyName` albo
 * `firstName` + `lastName`, a także `phoneNumber` i `email`. PUT zastępuje cały stan projektanta (pominięte pole
 * jest czyszczone), dlatego wszystkie pola są obowiązkowe w typie.
 */
export interface DesignerRequest {
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  phoneNumber: string;
  email: string;
  note: string | null;
}
