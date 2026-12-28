import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  Announcement,
  AnnouncementListFilters,
  AnnouncementRequest,
  EmployeeListItem,
  MyTaskRequest,
  ProjectListItem,
  Task,
  TaskListFilters,
  TaskRequest,
  TaskScope,
  TaskStatus,
  TaskSummary,
  TaskSummaryFilters,
} from './types';

const TASKS_PATH = '/api/tasks';
const MY_TASKS_PATH = '/api/tasks/my';
const ANNOUNCEMENTS_PATH = '/api/announcements';
const EMPLOYEES_PATH = '/api/employees';
const PROJECTS_PATH = '/api/projects';

/** Liczba elementów na stronie obu list. */
export const PAGE_SIZE = 10;

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

function tasksPath(scope: TaskScope): string {
  return scope === 'all' ? TASKS_PATH : MY_TASKS_PATH;
}

/**
 * `GET /api/tasks` (`TASK_VIEW_ALL`) albo `GET /api/tasks/my` (`TASK_READ`) - jedna strona zadań,
 * najbliższe terminy pierwsze, zadania bez terminu na końcu.
 */
export function fetchTasks(
  scope: TaskScope,
  filters: TaskListFilters,
  page: number,
  signal?: AbortSignal,
): Promise<PageResponse<Task>> {
  return http.get<PageResponse<Task>>(tasksPath(scope), {
    query: { ...filters, page, size: PAGE_SIZE },
    signal,
  });
}

async function countMyTasks(
  filters: TaskSummaryFilters,
  status: TaskStatus,
  signal?: AbortSignal,
): Promise<number> {
  const page = await http.get<PageResponse<Task>>(MY_TASKS_PATH, {
    query: { ...filters, status, size: 1 },
    signal,
  });
  return page.totalElements;
}

/**
 * Liczba zadań w każdym statusie dla filtrów listy (bez statusu). `GET /api/tasks/summary` jest tylko dla
 * `TASK_VIEW_ALL`; własne zadania nie mają podsumowania w backendzie, więc liczby pochodzą z `totalElements` list.
 */
export async function fetchTaskSummary(
  scope: TaskScope,
  filters: TaskSummaryFilters,
  signal?: AbortSignal,
): Promise<TaskSummary> {
  if (scope === 'all') {
    return http.get<TaskSummary>(`${TASKS_PATH}/summary`, { query: { ...filters }, signal });
  }
  const [todo, inProgress, done] = await Promise.all([
    countMyTasks(filters, 'TO_DO', signal),
    countMyTasks(filters, 'IN_PROGRESS', signal),
    countMyTasks(filters, 'DONE', signal),
  ]);
  return { total: todo + inProgress + done, todo, inProgress, done };
}

/** `GET /api/tasks/{id}` albo `GET /api/tasks/my/{id}` (cudze zadanie daje 404). */
export function fetchTask(scope: TaskScope, id: number, signal?: AbortSignal): Promise<Task> {
  return http.get<Task>(`${tasksPath(scope)}/${id}`, { signal });
}

/** `POST /api/tasks` - nowe zadanie ma zawsze status `TO_DO`. Wymaga `TASK_CREATE`. */
export function createTask(request: TaskRequest): Promise<Task> {
  return http.post<Task>(TASKS_PATH, request);
}

/**
 * `POST /api/tasks/my` - nowe zadanie w "Moich zadaniach", status `TO_DO`. Przypisanego ustala serwer
 * (zalogowany pracownik). Wymaga `TASK_CREATE_OWN`.
 */
export function createMyTask(request: MyTaskRequest): Promise<Task> {
  return http.post<Task>(MY_TASKS_PATH, request);
}

/** `PUT /api/tasks/{id}` - wszystkie pola oprócz statusu. Wymaga `TASK_UPDATE`. */
export function updateTask(id: number, request: TaskRequest): Promise<Task> {
  return http.put<Task>(`${TASKS_PATH}/${id}`, request);
}

/** `DELETE /api/tasks/{id}` - 204. Wymaga `TASK_DELETE`. */
export function deleteTask(id: number): Promise<void> {
  return http.delete<void>(`${TASKS_PATH}/${id}`);
}

/**
 * Zmiana statusu. Zakres `all`: `PATCH /api/tasks/{id}/status` na dowolny status (`TASK_UPDATE`).
 * Zakres `my`: tylko naprzód, `PATCH /api/tasks/my/{id}/start` albo `/complete` (`TASK_COMPLETE`).
 */
export function changeTaskStatus(scope: TaskScope, id: number, status: TaskStatus): Promise<Task> {
  if (scope === 'all') {
    return http.patch<Task>(`${TASKS_PATH}/${id}/status`, { status });
  }
  if (status === 'TO_DO') {
    return Promise.reject(new Error('Employees cannot move their own tasks back to TO_DO'));
  }
  const action = status === 'DONE' ? 'complete' : 'start';
  return http.patch<Task>(`${MY_TASKS_PATH}/${id}/${action}`);
}

/** `GET /api/announcements` - jedna strona ogłoszeń, najnowsze pierwsze. Wymaga `ANNOUNCEMENT_READ`. */
export function fetchAnnouncements(
  filters: AnnouncementListFilters,
  page: number,
  signal?: AbortSignal,
): Promise<PageResponse<Announcement>> {
  return http.get<PageResponse<Announcement>>(ANNOUNCEMENTS_PATH, {
    query: { ...filters, page, size: PAGE_SIZE },
    signal,
  });
}

/** `GET /api/announcements/{id}` */
export function fetchAnnouncement(id: number, signal?: AbortSignal): Promise<Announcement> {
  return http.get<Announcement>(`${ANNOUNCEMENTS_PATH}/${id}`, { signal });
}

/** `POST /api/announcements` - 403 także dla konta bez profilu pracownika. Wymaga `ANNOUNCEMENT_CREATE`. */
export function createAnnouncement(request: AnnouncementRequest): Promise<Announcement> {
  return http.post<Announcement>(ANNOUNCEMENTS_PATH, request);
}

/** `PUT /api/announcements/{id}` - autor i data publikacji bez zmian. Wymaga `ANNOUNCEMENT_UPDATE`. */
export function updateAnnouncement(
  id: number,
  request: AnnouncementRequest,
): Promise<Announcement> {
  return http.put<Announcement>(`${ANNOUNCEMENTS_PATH}/${id}`, request);
}

/** `DELETE /api/announcements/{id}` - 204. Wymaga `ANNOUNCEMENT_DELETE`. */
export function deleteAnnouncement(id: number): Promise<void> {
  return http.delete<void>(`${ANNOUNCEMENTS_PATH}/${id}`);
}

/** Wszystkie strony listy - do pól wyboru, które muszą zawierać każdy element. */
async function fetchAllPages<T>(path: string, sort: string, signal?: AbortSignal): Promise<T[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<T>>(path, { query: { sort, page, size: MAX_PAGE_SIZE }, signal });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/** Wszyscy pracownicy według nazwiska (`GET /api/employees`). Wymaga `EMPLOYEE_READ`. */
export function fetchAllEmployees(signal?: AbortSignal): Promise<EmployeeListItem[]> {
  return fetchAllPages<EmployeeListItem>(EMPLOYEES_PATH, 'lastName', signal);
}

/** Wszystkie projekty według nazwy (`GET /api/projects`). Wymaga `PROJECT_READ`. */
export function fetchAllProjects(signal?: AbortSignal): Promise<ProjectListItem[]> {
  return fetchAllPages<ProjectListItem>(PROJECTS_PATH, 'projectName', signal);
}
