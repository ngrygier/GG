import type { ProjectListParams, ProjectTaskScope, ProjectTaskStatus } from './types';

/** Klucze React Query modułu Projekty - jedno miejsce, żeby unieważnianie cache było spójne. */
export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (params: ProjectListParams) => [...projectKeys.lists(), params] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (id: number) => [...projectKeys.details(), id] as const,
  messages: (id: number) => [...projectKeys.detail(id), 'messages'] as const,
  tasks: (id: number) => [...projectKeys.detail(id), 'tasks'] as const,
  taskList: (
    id: number,
    scope: ProjectTaskScope,
    status: ProjectTaskStatus | undefined,
    page: number,
  ) => [...projectKeys.tasks(id), 'list', scope, status ?? null, page] as const,
  taskSummary: (id: number, scope: ProjectTaskScope) =>
    [...projectKeys.tasks(id), 'summary', scope] as const,
  contract: (id: number) => [...projectKeys.detail(id), 'contract'] as const,
  client: (id: number) => [...projectKeys.all, 'client', id] as const,
  clientDirectory: () => [...projectKeys.all, 'client-directory'] as const,
  offer: (id: number) => [...projectKeys.all, 'offer', id] as const,
  employees: () => [...projectKeys.all, 'employees'] as const,
};

/**
 * Prefiks cache modułu Umowy. Szczegóły umowy pokazują powiązany projekt (nazwę, status, daty), więc po
 * zmianie projektu dane umów są oznaczane jako nieaktualne.
 */
export const CONTRACTS_QUERY_PREFIX = ['contracts'] as const;

/** Prefiks cache modułu Zadania - zadania pokazują nazwę projektu. */
export const TASKS_QUERY_PREFIX = ['tasks'] as const;
