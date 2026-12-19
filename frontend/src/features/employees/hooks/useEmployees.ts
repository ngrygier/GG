import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchEmployees } from '../api';
import { employeeKeys } from '../queryKeys';
import type { EmployeeListParams } from '../types';

/** Strona listy pracowników z API. Przy zmianie strony, filtrów lub sortowania poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useEmployees(params: EmployeeListParams) {
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: ({ signal }) => fetchEmployees(params, signal),
    placeholderData: keepPreviousData,
  });
}
