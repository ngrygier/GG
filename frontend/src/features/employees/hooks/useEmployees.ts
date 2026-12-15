import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchEmployees } from '../api';
import { employeeKeys } from '../queryKeys';
import type { EmployeePosition } from '../types';

/** Lista pracowników z API. Przy zmianie stanowiska poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useEmployees(position: EmployeePosition | undefined) {
  return useQuery({
    queryKey: employeeKeys.list(position),
    queryFn: ({ signal }) => fetchEmployees(position, signal),
    placeholderData: keepPreviousData,
  });
}
