import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/ApiError';
import { deleteEmployee } from '../api';
import { employeeKeys } from '../queryKeys';

/**
 * Usunięcie pracownika. Listy znikają z cache (pobiorą się od nowa, bez mignięcia usuniętą osobą), a szczegóły są
 * tylko oznaczane jako nieaktualne - otwarty jeszcze profil nie wyśle zapytania zakończonego 404.
 */
export function useDeleteEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteEmployee(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: employeeKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: employeeKeys.detail(id),
        refetchType: 'none',
      });
    },
    onError: (error) => {
      // 404: ktoś usunął tę osobę wcześniej, więc lista w cache jest nieaktualna.
      if (isApiError(error) && error.isNotFound) {
        queryClient.removeQueries({ queryKey: employeeKeys.lists() });
      }
    },
  });
}
