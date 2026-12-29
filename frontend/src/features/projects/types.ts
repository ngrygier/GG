import type { PageParams } from '@/api/types';

/**
 * Typy modułu Projekty - 1:1 z DTO backendu (`pl.gg.crm.dto.project`). Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.ProjectStatus` - kolejność jak na liście projektów (etapy realizacji). */
export const PROJECT_STATUSES = [
  'PENDING',
  'TO_MEASURE',
  'IN_PRODUCTION',
  'TO_PAY',
  'COMPLETED',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * `ProjectResponseDTO` - ten sam kształt w liście i szczegółach. Klient i oferta są zwracane tylko jako id;
 * projekt nie zna swojej umowy (relację trzyma umowa - `ContractResponseDTO.projectId`).
 */
export interface Project {
  id: number;
  clientId: number;
  /** `null`, gdy projekt nie ma powiązanej oferty. Nie da się go zmienić przez API. */
  offerId: number | null;
  projectName: string;
  description: string | null;
  status: ProjectStatus;
  /** `LocalDate`, `yyyy-MM-dd`. */
  startDate: string | null;
  /** Termin realizacji (`LocalDate`, `yyyy-MM-dd`). */
  endDate: string | null;
  installationStreet: string;
  installationBuildingNumber: string;
  installationApartmentNumber: string | null;
  installationPostalCode: string;
  installationCity: string;
}

/**
 * `ProjectUpdateRequestDTO` - body `PUT /api/projects/{id}`. PUT zastępuje cały stan projektu, więc wysyłamy
 * komplet pól, także niezmienione. Oferty nie da się tu zmienić.
 */
export interface ProjectUpdateRequest {
  clientId: number;
  projectName: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
  installationStreet: string;
  installationBuildingNumber: string;
  installationApartmentNumber: string | null;
  installationPostalCode: string;
  installationCity: string;
}

/**
 * `ProjectStatusRequestDTO` - body `PATCH /api/projects/{id}/status`. `endDate: null` zachowuje obecny termin
 * (tym endpointem nie da się terminu wyczyścić).
 */
export interface ProjectStatusRequest {
  status: ProjectStatus;
  endDate: string | null;
}

/** Wartości `sort` listy - pola z `ProjectService.SORTABLE_FIELDS`. `id,asc` to domyślna kolejność backendu. */
export const PROJECT_SORTS = [
  'id,asc',
  'id,desc',
  'projectName,asc',
  'projectName,desc',
  'endDate,asc',
  'endDate,desc',
  'startDate,asc',
  'startDate,desc',
] as const;

export type ProjectSort = (typeof PROJECT_SORTS)[number];

/** Filtry `GET /api/projects` (łączone AND). Daty `yyyy-MM-dd`, granice włącznie. */
export interface ProjectListFilters {
  /** Szuka w nazwie, opisie, adresie montażu i nazwie klienta. */
  q?: string;
  clientId?: number;
  status?: ProjectStatus;
  /** Fragment miasta montażu. */
  city?: string;
  endDateFrom?: string;
  endDateTo?: string;
  sort?: ProjectSort;
}

export interface ProjectListParams extends ProjectListFilters, Required<Pick<PageParams, 'page'>> {}

/** Używane pola `ClientResponseDTO`. */
export interface ProjectClient {
  id: number;
  /** Nazwa firmy albo "Imię Nazwisko". */
  displayName: string;
  email: string;
  phoneNumber: string;
  active: boolean;
}

/** `pl.gg.crm.enums.OfferStatus`. */
export type ProjectOfferStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';

/** Używane pola `OfferResponseDTO`. */
export interface ProjectOffer {
  id: number;
  offerNumber: string;
  offerDate: string;
  validUntil: string;
  totalAmount: number;
  status: ProjectOfferStatus;
}

/** `pl.gg.crm.enums.ContractStatus`. */
export type ProjectContractStatus = 'DRAFT' | 'SENT' | 'SIGNED';

/** Używane pola `ContractResponseDTO`. */
export interface ProjectContract {
  id: number;
  clientId: number;
  offerId: number | null;
  projectId: number | null;
  contractNumber: string;
  signedDate: string | null;
  contractValue: number;
  status: ProjectContractStatus;
}

/** `pl.gg.crm.enums.TaskStatus`. */
export type ProjectTaskStatus = 'TO_DO' | 'IN_PROGRESS' | 'DONE';

/** `TaskEmployeeDTO` / `ProjectMessageAuthorDTO`. */
export interface PersonRef {
  id: number;
  firstName: string;
  lastName: string;
}

/** Używane pola `TaskResponseDTO`. */
export interface ProjectTask {
  id: number;
  name: string;
  status: ProjectTaskStatus;
  /** Instant (ISO-8601). */
  deadline: string | null;
  completedAt: string | null;
  employees: PersonRef[];
}

/** `TaskSummaryResponseDTO`. */
export interface ProjectTaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
}

/**
 * Zakres zadań: `all` - `GET /api/tasks?projectId=` (`TASK_VIEW_ALL`), `my` - `GET /api/tasks/my?projectId=`
 * (tylko zadania zalogowanego pracownika).
 */
export type ProjectTaskScope = 'all' | 'my';

/** `ProjectMessageResponseDTO`. */
export interface ProjectMessage {
  id: number;
  content: string;
  /** Instant (ISO-8601). */
  createdAt: string;
  /** `null`, gdy autor (pracownik) został usunięty. */
  author: PersonRef | null;
}

/** `ProjectMessageRequestDTO` - autora i datę ustala serwer. */
export interface ProjectMessageRequest {
  content: string;
}

/** Używane pola `EmployeeResponseDTO` - do rozpoznania własnych wiadomości na czacie. */
export interface ProjectEmployee {
  id: number;
  userId: number | null;
}
