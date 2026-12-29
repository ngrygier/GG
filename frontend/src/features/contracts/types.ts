import type { PageParams } from '@/api/types';

/**
 * Typy modułu Umowy - 1:1 z DTO backendu (`pl.gg.crm.dto.contract`). Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.ContractStatus`. */
export const CONTRACT_STATUSES = ['DRAFT', 'SENT', 'SIGNED'] as const;

export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

/** `ContractResponseDTO` - ten sam kształt w liście i szczegółach. Powiązania są zwracane tylko jako id. */
export interface Contract {
  id: number;
  clientId: number;
  /** `null`, gdy umowa powstała niezależnie od oferty. */
  offerId: number | null;
  /** `null`, dopóki umowa nie ma projektu. */
  projectId: number | null;
  contractNumber: string;
  /** `LocalDate`, `yyyy-MM-dd`; `null`, dopóki umowa nie jest podpisana. */
  signedDate: string | null;
  contractValue: number;
  status: ContractStatus;
}

/**
 * `ContractRequestDTO` - body `PUT /api/contracts/{id}`. PUT zastępuje cały stan umowy, więc zawsze wysyłamy
 * bieżące `projectId` (pominięcie odpięłoby projekt). `signedDate` - tylko dla `SIGNED`.
 */
export interface ContractRequest {
  clientId: number;
  projectId: number | null;
  contractNumber: string;
  signedDate: string | null;
  contractValue: number;
  status: ContractStatus;
}

/** `ContractStatusRequestDTO` - body `PATCH /api/contracts/{id}/status`. */
export interface ContractStatusRequest {
  status: ContractStatus;
  signedDate: string | null;
}

/**
 * Wartości `sort` listy - pola z `ContractService.SORTABLE_FIELDS`. `id,desc` (najnowsze) to domyślna kolejność
 * backendu (`ContractService.DEFAULT_SORT`), więc nie trafia do adresu.
 */
export const CONTRACT_SORTS = [
  'id,desc',
  'id,asc',
  'contractNumber,asc',
  'contractNumber,desc',
  'contractValue,desc',
  'contractValue,asc',
  'signedDate,asc',
] as const;

export type ContractSort = (typeof CONTRACT_SORTS)[number];

/** `GET /api/contracts` nie ma wyszukiwania ani filtrów - tylko strona i kolejność. */
export interface ContractListParams extends Required<Pick<PageParams, 'page'>> {
  sort?: ContractSort;
}

/**
 * Widok listy w adresie URL: parametry API i filtr statusu. Backend nie filtruje po statusie, więc filtr
 * jest wykonywany w przeglądarce na komplecie umów (zob. `useContractList`).
 */
export interface ContractListView extends ContractListParams {
  status?: ContractStatus;
}

/** Używane pola `ClientResponseDTO`. */
export interface ContractClient {
  id: number;
  /** Nazwa firmy albo "Imię Nazwisko". */
  displayName: string;
  email: string;
  phoneNumber: string;
}

/** `pl.gg.crm.enums.OfferStatus`. */
export type ContractOfferStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';

/** Używane pola `OfferResponseDTO` - oferta źródłowa umowy. */
export interface ContractOffer {
  id: number;
  offerNumber: string;
  offerDate: string;
  totalAmount: number;
  status: ContractOfferStatus;
}

/** `pl.gg.crm.enums.ProjectStatus`. */
export type ContractProjectStatus =
  'PENDING' | 'TO_MEASURE' | 'IN_PRODUCTION' | 'TO_PAY' | 'COMPLETED';

/** Używane pola `ProjectResponseDTO` - projekt powiązany z umową. */
export interface ContractProject {
  id: number;
  projectName: string;
  status: ContractProjectStatus;
  startDate: string | null;
  endDate: string | null;
}
