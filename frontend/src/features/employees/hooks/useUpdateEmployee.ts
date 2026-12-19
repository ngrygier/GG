import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateEmployee } from '../api';
import { employeeKeys } from '../queryKeys';
import type { EmployeeUpdateRequest } from '../types';

interface UpdateEmployeeVariables {
  id: number;
  request: EmployeeUpdateRequest;
}

/** Edycja pracownika. Po sukcesie profil ma od razu nowe dane, a listy odświeżą się przy wyświetleniu. */
export function useUpdateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: UpdateEmployeeVariables) => updateEmployee(id, request),
    onSuccess: (employee) => {
      queryClient.setQueryData(employeeKeys.detail(employee.id), employee);
      void queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
  });
}
