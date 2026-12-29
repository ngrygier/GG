/** Typy modułu "Zadania i ogłoszenia" - odpowiedniki DTO backendu (`dto.task`, `dto.announcement`). */

import type { EmployeePosition } from '@/features/employees/types';

/** `pl.gg.crm.enums.TaskStatus` */
export type TaskStatus = 'TO_DO' | 'IN_PROGRESS' | 'DONE';

/** Pracownik w zadaniu (`TaskEmployeeDTO`) lub autor ogłoszenia (`AnnouncementAuthorDTO`). */
export interface PersonRef {
  id: number;
  firstName: string;
  lastName: string;
}

/** `TaskProjectDTO` */
export interface ProjectRef {
  id: number;
  name: string;
}

/** `TaskResponseDTO` */
export interface Task {
  id: number;
  name: string;
  description: string;
  status: TaskStatus;
  completedAt: string | null;
  deadline: string | null;
  createdAt: string;
  /**
   * Przypisani pracownicy posortowani po nazwisku, imieniu i id. Pusta lista tylko wtedy, gdy wszyscy
   * przypisani zostali usunięci.
   */
  employees: PersonRef[];
  /** `null`, gdy zadanie nie jest związane z projektem. */
  project: ProjectRef | null;
}

/** `TaskRequestDTO` - `POST` i `PUT` (pełny stan bez statusu). */
export interface TaskRequest {
  name: string;
  description: string;
  /** Co najmniej jeden; przy edycji zastępuje cały dotychczasowy zbiór przypisanych. */
  employeeIds: number[];
  projectId: number | null;
  deadline: string | null;
}

/**
 * `MyTaskRequestDTO` - `POST /api/tasks/my`. Bez pracowników: przypisanym zostaje zawsze zalogowany pracownik
 * (z tokenu).
 */
export type MyTaskRequest = Omit<TaskRequest, 'employeeIds'>;

/** `TaskSummaryResponseDTO` */
export interface TaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
}

/**
 * Zakres widocznych zadań: `all` - wszystkie (`/api/tasks`, wymaga `TASK_VIEW_ALL`),
 * `my` - tylko zadania zalogowanego pracownika (`/api/tasks/my`).
 */
export type TaskScope = 'all' | 'my';

/** Filtry z panelu, wspólne dla listy i podsumowania. Daty `yyyy-MM-dd`, granice włącznie. */
export interface TaskPanelFilters {
  /** Tylko w zakresie `all`. */
  employeeId?: number;
  projectId?: number;
  deadlineFrom?: string;
  deadlineTo?: string;
  createdFrom?: string;
  createdTo?: string;
}

export interface TaskSummaryFilters extends TaskPanelFilters {
  /** Fragment nazwy zadania. */
  q?: string;
}

export interface TaskListFilters extends TaskSummaryFilters {
  status?: TaskStatus;
}

/** `AnnouncementResponseDTO` */
export interface Announcement {
  id: number;
  title: string;
  content: string;
  publishedAt: string;
  expiresAt: string | null;
  expired: boolean;
  /** `null`, gdy autor został usunięty. */
  author: PersonRef | null;
}

/** `AnnouncementRequestDTO` - autora i datę publikacji ustala serwer. */
export interface AnnouncementRequest {
  title: string;
  content: string;
  expiresAt: string | null;
}

export interface AnnouncementPanelFilters {
  authorId?: number;
  publishedFrom?: string;
  publishedTo?: string;
  /** Wymaga `ANNOUNCEMENT_UPDATE` - bez niego backend odpowiada 403. */
  includeExpired?: boolean;
}

export interface AnnouncementListFilters extends AnnouncementPanelFilters {
  /** Fragment tytułu. */
  q?: string;
}

/** Używane pola `EmployeeResponseDTO`. */
export interface EmployeeListItem extends PersonRef {
  position: EmployeePosition;
}

/** Używane pola `ProjectResponseDTO`. */
export interface ProjectListItem {
  id: number;
  projectName: string;
}
