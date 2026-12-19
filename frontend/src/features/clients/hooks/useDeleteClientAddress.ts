import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteClientAddress } from '../api';
import { clientKeys } from '../queryKeys';
import type { Client } from '../types';

/** Usunięcie adresu klienta. Po sukcesie adres znika z danych klienta, a szczegóły i listy są odświeżane. */
export function useDeleteClientAddress(clientId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (addressId: number) => deleteClientAddress(clientId, addressId),
    onSuccess: (_data, addressId) => {
      queryClient.setQueryData<Client>(
        clientKeys.detail(clientId),
        (client) =>
          client && {
            ...client,
            addresses: client.addresses.filter((address) => address.id !== addressId),
          },
      );
      void queryClient.invalidateQueries({ queryKey: clientKeys.detail(clientId) });
      void queryClient.invalidateQueries({ queryKey: clientKeys.lists() });
    },
  });
}
