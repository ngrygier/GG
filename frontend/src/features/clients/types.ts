/**
 * Typy modułu Klienci - 1:1 z DTO backendu (`pl.gg.crm.dto.client`). Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.ClientType` - wyliczany z `companyName` (firma = niepusta nazwa firmy). */
export type ClientType = 'INDIVIDUAL' | 'COMPANY';

/** `ClientAddressResponseDTO` */
export interface ClientAddress {
  id: number;
  street: string;
  buildingNumber: string;
  apartmentNumber: string | null;
  postalCode: string;
  city: string;
}

/** `ClientDesignerDTO` - projektant, który polecił klienta firmie. */
export interface ClientDesigner {
  id: number;
  firstName: string;
  lastName: string;
}

/** `ClientResponseDTO` - ten sam kształt w liście (`GET /api/clients`) i szczegółach (`GET /api/clients/{id}`). */
export interface Client {
  id: number;
  type: ClientType;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  displayName: string;
  email: string;
  /** Znormalizowany przez backend: opcjonalny `+` i cyfry, np. `500123456`. */
  phoneNumber: string;
  active: boolean;
  /** `Instant` jako tekst ISO-8601. */
  createdAt: string;
  addresses: ClientAddress[];
  /** Projektant, który polecił klienta; `null` = brak. */
  designer: ClientDesigner | null;
}

/**
 * Parametry zapytania `GET /api/clients` (`ClientController.getClients`) używane przez frontend.
 * Nazwy i formaty dokładnie jak w backendzie; puste wartości klient HTTP pomija.
 */
export interface ClientListFilters {
  /** Wyszukiwanie tekstowe (max 100 znaków): imię, nazwisko, firma, e-mail, telefon, adres. */
  q?: string;
  active?: boolean;
  /** Fragment nazwy miejscowości (max 100). */
  city?: string;
  /** Fragment nazwy ulicy (max 100). */
  street?: string;
  /** Prefiks kodu pocztowego (max 10). */
  postalCode?: string;
  /** Data utworzenia od (włącznie), `yyyy-MM-dd`. */
  createdFrom?: string;
  /** Data utworzenia do (włącznie), `yyyy-MM-dd`. */
  createdTo?: string;
}

/** `ClientAddressRequestDTO` - adres w żądaniu utworzenia klienta (i w przyszłych endpointach adresów). */
export interface ClientAddressRequest {
  street: string;
  buildingNumber: string;
  apartmentNumber: string | null;
  postalCode: string;
  city: string;
}

/**
 * `ClientCreateRequestDTO` - body `POST /api/clients`.
 * Wymagane: `companyName` albo `firstName` + `lastName`, a także `email` i `phoneNumber`.
 */
export interface ClientCreateRequest {
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string;
  phoneNumber: string;
  addresses: ClientAddressRequest[];
  /**
   * Status nie jest ustawiany przez użytkownika. Docelowo ma wynikać z projektów w realizacji, czego backend jeszcze
   * nie udostępnia - do tego czasu nowy klient jest zapisywany jako nieaktywny (`false`).
   */
  active: boolean;
  /** Projektant, który polecił klienta; `null` = brak. Formularz jeszcze go nie wybiera. */
  designerId: number | null;
}

/**
 * `ClientUpdateRequestDTO` - body `PUT /api/clients/{id}`. PUT zastępuje cały stan klienta: pominięte pole
 * opcjonalne oznacza jego wyczyszczenie. Adresy nie są tu zmieniane (mają osobne endpointy).
 */
export interface ClientUpdateRequest {
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  email: string;
  phoneNumber: string;
  /** Wymagane przez backend. Formularz nie zmienia statusu - wysyła bieżącą wartość pobraną z API. */
  active: boolean;
  /**
   * Formularz nie zmienia projektanta - wysyła bieżącą wartość pobraną z API (jak `active`).
   * Pominięcie pola wyczyściłoby projektanta, bo PUT zastępuje cały stan klienta.
   */
  designerId: number | null;
}
