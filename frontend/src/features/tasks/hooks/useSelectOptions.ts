import { useQuery } from '@tanstack/react-query';
import type { SelectOption } from '@/components/ui/FormField';
import { fetchAllEmployees, fetchAllProjects } from '../api';
import { getPersonName } from '../format';
import { taskKeys } from '../queryKeys';
import type { EmployeeListItem, ProjectListItem } from '../types';

const toEmployeeOptions = (employees: EmployeeListItem[]): SelectOption[] =>
  employees.map((employee) => ({ value: String(employee.id), label: getPersonName(employee) }));

const toProjectOptions = (projects: ProjectListItem[]): SelectOption[] =>
  projects.map((project) => ({ value: String(project.id), label: project.projectName }));

/** Pracownicy do pola wyboru. `enabled: false` dla osób bez `EMPLOYEE_READ`. */
export function useEmployeeOptions(enabled = true) {
  return useQuery({
    queryKey: taskKeys.employeeOptions(),
    queryFn: ({ signal }) => fetchAllEmployees(signal),
    select: toEmployeeOptions,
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
