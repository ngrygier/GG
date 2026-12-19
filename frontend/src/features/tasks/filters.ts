import { isSupportedDate } from './dateTime';
import { parseId } from './format';
import type {
  AnnouncementListFilters,
  AnnouncementPanelFilters,
  TaskListFilters,
  TaskPanelFilters,
  TaskStatus,
} from './types';

/**
 * Filtry obu list <-> parametry adresu URL. Nazwy parametrów są takie same jak w API, więc link
 * do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** `@Size` parametru `q` w `TaskController` i `AnnouncementController`. */
export const SEARCH_MAX_LENGTH = 100;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TASK_STATUSES: readonly string[] = ['TO_DO', 'IN_PROGRESS', 'DONE'] satisfies TaskStatus[];

function readSearch(params: URLSearchParams): string | undefined {
  return params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH) || undefined;
}

function readId(params: URLSearchParams, key: string): number | undefined {
  return parseId(params.get(key)) ?? undefined;
}

function readDate(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  return value && ISO_DATE.test(value) ? value : undefined;
}

function readStatus(params: URLSearchParams): TaskStatus | undefined {
  const value = params.get('status');
  return value && TASK_STATUSES.includes(value) ? (value as TaskStatus) : undefined;
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
export function compact<T extends object>(filters: T): T {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  ) as T;
}

export function parseTaskFilters(params: URLSearchParams): TaskListFilters {
  return compact<TaskListFilters>({
    q: readSearch(params),
    status: readStatus(params),
    employeeId: readId(params, 'employeeId'),
    projectId: readId(params, 'projectId'),
    deadlineFrom: readDate(params, 'deadlineFrom'),
    deadlineTo: readDate(params, 'deadlineTo'),
    createdFrom: readDate(params, 'createdFrom'),
    createdTo: readDate(params, 'createdTo'),
  });
}

/** Własne zadania (`/api/tasks/my`) nie mają filtra pracownika - ustala go serwer. */
export function parseMyTaskFilters(params: URLSearchParams): TaskListFilters {
  return compact<TaskListFilters>({ ...parseTaskFilters(params), employeeId: undefined });
}

/** Filtry osoby zarządzającej ogłoszeniami. */
export function parseManagedAnnouncementFilters(params: URLSearchParams): AnnouncementListFilters {
  return compact<AnnouncementListFilters>({
    ...parseAnnouncementFilters(params),
    includeExpired: params.get('includeExpired') === 'true' ? true : undefined,
  });
}

/** Bez `includeExpired`, które bez `ANNOUNCEMENT_UPDATE` kończy się odpowiedzią 403. */
export function parseAnnouncementFilters(params: URLSearchParams): AnnouncementListFilters {
  return compact<AnnouncementListFilters>({
    q: readSearch(params),
    authorId: readId(params, 'authorId'),
    publishedFrom: readDate(params, 'publishedFrom'),
    publishedTo: readDate(params, 'publishedTo'),
  });
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

export function toSearchParams(filters: object, page: number): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compact(filters))) {
    params.set(key, String(value));
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}

export function countFilters(filters: object): number {
  return Object.keys(compact(filters)).length;
}

type RangeErrors<T> = Partial<Record<keyof T, string>>;

/** Te same reguły zakresu dat, które backend egzekwuje odpowiedzią 400 (`DayRangeValidation`). */
function checkRange<T extends object>(
  errors: RangeErrors<T>,
  filters: T,
  fromKey: keyof T & string,
  toKey: keyof T & string,
): void {
  const from = filters[fromKey] as string | undefined;
  const to = filters[toKey] as string | undefined;
  const unsupported = 'Podaj datę z lat 1900–9999.';
  if (from && !isSupportedDate(from)) {
    errors[fromKey] = unsupported;
  }
  if (to && !isSupportedDate(to)) {
    errors[toKey] = unsupported;
  } else if (from && to && from > to) {
    errors[toKey] = 'Data końcowa nie może być wcześniejsza niż początkowa.';
  }
}

export function validateTaskFilters(filters: TaskPanelFilters): RangeErrors<TaskPanelFilters> {
  const errors: RangeErrors<TaskPanelFilters> = {};
  checkRange(errors, filters, 'deadlineFrom', 'deadlineTo');
  checkRange(errors, filters, 'createdFrom', 'createdTo');
  return errors;
}

export function validateAnnouncementFilters(
  filters: AnnouncementPanelFilters,
): RangeErrors<AnnouncementPanelFilters> {
  const errors: RangeErrors<AnnouncementPanelFilters> = {};
  checkRange(errors, filters, 'publishedFrom', 'publishedTo');
  return errors;
}
