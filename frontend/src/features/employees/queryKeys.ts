import type { EmployeePosition } from './types';

/** Klucze React Query modułu Pracownicy - jedno miejsce, żeby unieważnianie cache było spójne. */
export const employeeKeys = {
  all: ['employees'] as const,
  lists: () => [...employeeKeys.all, 'list'] as const,
  list: (position: EmployeePosition | undefined) =>
    [...employeeKeys.lists(), { position }] as const,
  details: () => [...employeeKeys.all, 'detail'] as const,
  detail: (id: number) => [...employeeKeys.details(), id] as const,
  tasks: (id: number) => [...employeeKeys.all, 'tasks', id] as const,
};
