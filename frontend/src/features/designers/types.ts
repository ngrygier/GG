/**
 * Typy modułu Projektanci - 1:1 z DTO backendu (`pl.gg.crm.dto.designer`). Bez pól, których backend nie zwraca.
 */

/** `DesignerResponseDTO` - ten sam kształt w liście i szczegółach. */
export interface Designer {
  id: number;
  firstName: string;
  lastName: string;
  /** Znormalizowany przez backend: opcjonalny `+` i cyfry, np. `500123456`. */
  phoneNumber: string;
  email: string;
}

/** Filtry `GET /api/designers` (`DesignerController.getDesigners`): fragmenty tekstu łączone AND. */
export interface DesignerFieldFilters {
  /** Max 50 znaków. */
  firstName?: string;
  /** Max 50 znaków. */
  lastName?: string;
  /** Max 100 znaków. */
  email?: string;
  /** Fragment numeru (max 20), separatory są ignorowane. */
  phoneNumber?: string;
}

/**
 * Parametry listy projektantów. Wyszukiwanie (`q`) i filtry pól to w backendzie osobne endpointy, których nie da się
 * połączyć w jednym zapytaniu - dlatego ustawione jest albo `q`, albo filtry pól (zob. `designerFilters.ts`).
 */
export interface DesignerListFilters extends DesignerFieldFilters {
  /** Fragment imienia, nazwiska, e-maila lub telefonu (max 100). */
  q?: string;
}

/** `DesignerCreateRequestDTO` i `DesignerUpdateRequestDTO` - identyczne pola, wszystkie wymagane. */
export interface DesignerRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
}
