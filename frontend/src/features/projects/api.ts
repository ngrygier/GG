import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  Project,
  ProjectClient,
  ProjectContract,
  ProjectEmployee,
  ProjectListParams,
  ProjectMessage,
  ProjectMessageRequest,
  ProjectOffer,
  ProjectStatusRequest,
  ProjectTask,
  ProjectTaskScope,
  ProjectTaskStatus,
  ProjectTaskSummary,
  ProjectUpdateRequest,
} from './types';

const PROJECTS_PATH = '/api/projects';
const CLIENTS_PATH = '/api/clients';
const OFFERS_PATH = '/api/offers';
const CONTRACTS_PATH = '/api/contracts';
const TASKS_PATH = '/api/tasks';
const MY_TASKS_PATH = '/api/tasks/my';
const EMPLOYEES_PATH = '/api/employees';

/** Stała liczba projektów na stronie listy. */
export const PROJECTS_PAGE_SIZE = 10;

/** Liczba zadań na stronie zakładki "Zadania". */
export const PROJECT_TASKS_PAGE_SIZE = 10;

/** Liczba wiadomości czatu pobieranych naraz (kolejne strony = starsze wiadomości). */
export const MESSAGES_PAGE_SIZE = 30;

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

/** Wszystkie elementy listy z paginacją (kolejne strony po {@link MAX_PAGE_SIZE}). */
async function fetchAllPages<T>(path: string, sort: string, signal?: AbortSignal): Promise<T[]> {
  const fetchPage = (page: number) =>
    http.get<PageResponse<T>>(path, { query: { sort, page, size: MAX_PAGE_SIZE }, signal });

  const first = await fetchPage(0);
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) => fetchPage(index + 1)),
  );
  return [first, ...others].flatMap((page) => page.content);
}

/**
 * `GET /api/projects` - jedna strona projektów z filtrami łączonymi AND (`q`, `clientId`, `status`, `city`,
 * `endDateFrom`, `endDateTo`) i kolejnością `sort`. Wymaga `PROJECT_READ`.
 */
export function fetchProjects(
  params: ProjectListParams,
  signal?: AbortSignal,
): Promise<PageResponse<Project>> {
  return http.get<PageResponse<Project>>(PROJECTS_PATH, {
    query: { ...params, size: PROJECTS_PAGE_SIZE },
    signal,
  });
}

/** `GET /api/projects/{id}` - 404, gdy projekt nie istnieje. Wymaga `PROJECT_READ`. */
export function fetchProject(id: number, signal?: AbortSignal): Promise<Project> {
  return http.get<Project>(`${PROJECTS_PATH}/${id}`, { signal });
}

/**
 * `PUT /api/projects/{id}` - pełny stan projektu (bez oferty). 404 dla nieistniejącego projektu lub klienta,
 * 409 dla nieaktywnego nowego klienta, 400 przy terminie przed datą rozpoczęcia. Wymaga `PROJECT_UPDATE`.
 */
export function updateProject(id: number, request: ProjectUpdateRequest): Promise<Project> {
  return http.put<Project>(`${PROJECTS_PATH}/${id}`, request);
}

/**
 * `PATCH /api/projects/{id}/status` - status i opcjonalnie termin realizacji. Backend przyjmuje dowolne
 * przejście między statusami. Wymaga `PROJECT_UPDATE`.
 */
export function updateProjectStatus(id: number, request: ProjectStatusRequest): Promise<Project> {
  return http.patch<Project>(`${PROJECTS_PATH}/${id}/status`, request);
}

/** `GET /api/projects/{id}/messages` - strona czatu, najnowsze wiadomości pierwsze. Wymaga `PROJECT_READ`. */
export function fetchProjectMessages(
  projectId: number,
  page: number,
  signal?: AbortSignal,
): Promise<PageResponse<ProjectMessage>> {
  return http.get<PageResponse<ProjectMessage>>(`${PROJECTS_PATH}/${projectId}/messages`, {
    query: { page, size: MESSAGES_PAGE_SIZE },
    signal,
  });
}

/** `POST /api/projects/{id}/messages` - 201 z wiadomością; autor to zalogowany pracownik. */
export function sendProjectMessage(
  projectId: number,
  request: ProjectMessageRequest,
): Promise<ProjectMessage> {
  return http.post<ProjectMessage>(`${PROJECTS_PATH}/${projectId}/messages`, request);
}

/** Wszyscy klienci alfabetycznie (`GET /api/clients`) - nazwy na liście i pole wyboru. Wymaga `CLIENT_READ`. */
export function fetchAllClients(signal?: AbortSignal): Promise<ProjectClient[]> {
  return fetchAllPages<ProjectClient>(CLIENTS_PATH, 'sortName,asc', signal);
}

/** `GET /api/clients/{id}` - klient projektu. Wymaga `CLIENT_READ`. */
export function fetchProjectClient(id: number, signal?: AbortSignal): Promise<ProjectClient> {
  return http.get<ProjectClient>(`${CLIENTS_PATH}/${id}`, { signal });
}

/** `GET /api/offers/{id}` - oferta powiązana z projektem. Wymaga `OFFER_READ`. */
export function fetchProjectOffer(id: number, signal?: AbortSignal): Promise<ProjectOffer> {
  return http.get<ProjectOffer>(`${OFFERS_PATH}/${id}`, { signal });
}

/**
 * Umowa projektu. Projekt nie zna swojej umowy, a `GET /api/contracts` nie filtruje po projekcie, więc
 * przeglądamy komplet umów (`contracts.project_id` jest unikalne - najwyżej jedna umowa). `null` - projekt nie
 * ma umowy. Wymaga `CONTRACT_READ`.
 */
export async function fetchProjectContract(
  projectId: number,
  signal?: AbortSignal,
): Promise<ProjectContract | null> {
  const contracts = await fetchAllPages<ProjectContract>(CONTRACTS_PATH, 'id,desc', signal);
  return contracts.find((contract) => contract.projectId === projectId) ?? null;
}

/**
 * Zadania projektu: `GET /api/tasks?projectId=` (`TASK_VIEW_ALL`) albo `GET /api/tasks/my?projectId=`
 * (własne zadania). Najbliższe terminy pierwsze.
 */
export function fetchProjectTasks(
  scope: ProjectTaskScope,
  projectId: number,
  status: ProjectTaskStatus | undefined,
  page: number,
  signal?: AbortSignal,
): Promise<PageResponse<ProjectTask>> {
  return http.get<PageResponse<ProjectTask>>(scope === 'all' ? TASKS_PATH : MY_TASKS_PATH, {
    query: { projectId, status, page, size: PROJECT_TASKS_PAGE_SIZE },
    signal,
  });
}

async function countMyProjectTasks(
  projectId: number,
  status: ProjectTaskStatus,
  signal?: AbortSignal,
): Promise<number> {
  const page = await http.get<PageResponse<ProjectTask>>(MY_TASKS_PATH, {
    query: { projectId, status, size: 1 },
    signal,
  });
  return page.totalElements;
}

/**
 * Liczba zadań projektu w każdym statusie. `GET /api/tasks/summary` jest tylko dla `TASK_VIEW_ALL`; dla
 * własnych zadań liczby pochodzą z `totalElements` list (jak w module Zadania).
 */
export async function fetchProjectTaskSummary(
  scope: ProjectTaskScope,
  projectId: number,
  signal?: AbortSignal,
): Promise<ProjectTaskSummary> {
  if (scope === 'all') {
    return http.get<ProjectTaskSummary>(`${TASKS_PATH}/summary`, {
      query: { projectId },
      signal,
    });
  }
  const [todo, inProgress, done] = await Promise.all([
    countMyProjectTasks(projectId, 'TO_DO', signal),
    countMyProjectTasks(projectId, 'IN_PROGRESS', signal),
    countMyProjectTasks(projectId, 'DONE', signal),
  ]);
  return { total: todo + inProgress + done, todo, inProgress, done };
}

/** Wszyscy pracownicy (`GET /api/employees`) - do rozpoznania własnych wiadomości. Wymaga `EMPLOYEE_READ`. */
export function fetchAllEmployees(signal?: AbortSignal): Promise<ProjectEmployee[]> {
  return fetchAllPages<ProjectEmployee>(EMPLOYEES_PATH, 'id', signal);
}
