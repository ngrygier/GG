import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateClient } from '../api';
import { clientKeys } from '../queryKeys';
import type { ClientUpdateRequest } from '../types';

interface UpdateClientVariables {
  id: number;
  request: ClientUpdateRequest;
}

/** Edycja danych klienta. Po sukcesie profil ma od razu nowe dane, a listy odświeżą się przy wyświetleniu. */
export function useUpdateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: UpdateClientVariables) => updateClient(id, request),
    onSuccess: (client) => {
      queryClient.setQueryData(clientKeys.detail(client.id), client);
      void queryClient.invalidateQueries({ queryKey: clientKeys.lists() });
    },
  });
}
