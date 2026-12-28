import type { EmployeeListParams } from './types';

/** Klucze React Query modułu Pracownicy - jedno miejsce, żeby unieważnianie cache było spójne. */
export const employeeKeys = {
  all: ['employees'] as const,
  lists: () => [...employeeKeys.all, 'list'] as const,
  list: (params: EmployeeListParams) => [...employeeKeys.lists(), params] as const,
  details: () => [...employeeKeys.all, 'detail'] as const,
  detail: (id: number) => [...employeeKeys.details(), id] as const,
  allTasks: () => [...employeeKeys.all, 'tasks'] as const,
  tasks: (id: number) => [...employeeKeys.allTasks(), id] as const,
};
