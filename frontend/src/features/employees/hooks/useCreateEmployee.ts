import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createEmployee } from '../api';
import { employeeKeys } from '../queryKeys';

/**
 * Dodanie pracownika. Po sukcesie profil trafia do cache, a listy odświeżą się przy następnym wyświetleniu.
 * `gcTime: 0` - odpowiedź zawiera hasło tymczasowe, więc nie zostaje w cache po opuszczeniu strony.
 */
export function useCreateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createEmployee,
    gcTime: 0,
    onSuccess: ({ employee }) => {
      queryClient.setQueryData(employeeKeys.detail(employee.id), employee);
      void queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
  });
}
