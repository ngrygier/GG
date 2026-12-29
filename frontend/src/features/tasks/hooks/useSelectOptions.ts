import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import type { SelectOption } from '@/components/ui/FormField';
import { fetchAllEmployees, fetchAllProjects } from '../api';
import { getPersonName } from '../format';
import { taskKeys } from '../queryKeys';
import type { EmployeeListItem, ProjectListItem } from '../types';

/** `EmployeeRole.OWNER` - rola w tokenie odpowiada stanowisku zalogowanego pracownika. */
const OWNER_ROLE = 'OWNER';

const toEmployeeOptions = (employees: EmployeeListItem[]): SelectOption[] =>
  employees.map((employee) => ({ value: String(employee.id), label: getPersonName(employee) }));

const toProjectOptions = (projects: ProjectListItem[]): SelectOption[] =>
  projects.map((project) => ({ value: String(project.id), label: project.projectName }));

/**
 * Pracownicy do pola wyboru. `enabled: false` dla osób bez `EMPLOYEE_READ`.
 * Właściciela może przypisać tylko właściciel (inaczej backend odpowiada 400), a zadania z właścicielem są
 * przed pozostałymi ukryte - dlatego dla nich właściciele nie trafiają do opcji.
 */
export function useEmployeeOptions(enabled = true) {
  const { session } = useAuth();
  const includeOwners = session?.claims.roles.includes(OWNER_ROLE) ?? false;
  const select = useCallback(
    (employees: EmployeeListItem[]) =>
      toEmployeeOptions(
        includeOwners
          ? employees
          : employees.filter((employee) => employee.position !== OWNER_ROLE),
      ),
    [includeOwners],
  );

  return useQuery({
    queryKey: taskKeys.employeeOptions(),
    queryFn: ({ signal }) => fetchAllEmployees(signal),
    select,
    enabled,
  });
}

export function useProjectOptions() {
  return useQuery({
    queryKey: taskKeys.projectOptions(),
    queryFn: ({ signal }) => fetchAllProjects(signal),
    select: toProjectOptions,
  });
}
