import type {
  AnnouncementListFilters,
  TaskListFilters,
  TaskScope,
  TaskSummaryFilters,
} from './types';

/** Klucze React Query zadań. Zakres jest częścią klucza - `all` i `my` to różne endpointy. */
export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (scope: TaskScope, filters: TaskListFilters, page: number) =>
    [...taskKeys.lists(), scope, filters, page] as const,
  summaries: () => [...taskKeys.all, 'summary'] as const,
  summary: (scope: TaskScope, filters: TaskSummaryFilters) =>
    [...taskKeys.summaries(), scope, filters] as const,
  details: () => [...taskKeys.all, 'detail'] as const,
  detail: (scope: TaskScope, id: number) => [...taskKeys.details(), scope, id] as const,
  /** Listy do pól wyboru w formularzu i filtrach. */
  employeeOptions: () => [...taskKeys.all, 'employee-options'] as const,
  projectOptions: () => [...taskKeys.all, 'project-options'] as const,
};

export const announcementKeys = {
  all: ['announcements'] as const,
  lists: () => [...announcementKeys.all, 'list'] as const,
  list: (filters: AnnouncementListFilters, page: number) =>
    [...announcementKeys.lists(), filters, page] as const,
  details: () => [...announcementKeys.all, 'detail'] as const,
  detail: (id: number) => [...announcementKeys.details(), id] as const,
};
