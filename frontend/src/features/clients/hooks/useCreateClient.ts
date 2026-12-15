import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createClient } from '../api';
import { clientKeys } from '../queryKeys';

/**
 * Dodanie klienta. Po sukcesie: profil nowego klienta trafia do cache (otwiera się od razu),
 * a listy są oznaczane jako nieaktualne i odświeżą się przy następnym wyświetleniu.
 */
export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createClient,
    onSuccess: (client) => {
      queryClient.setQueryData(clientKeys.detail(client.id), client);
      void queryClient.invalidateQueries({ queryKey: clientKeys.lists() });
    },
  });
}
