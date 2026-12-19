import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createClientAddress, updateClientAddress } from '../api';
import { clientKeys } from '../queryKeys';
import type { Client, ClientAddressRequest } from '../types';

interface SaveAddressVariables {
  /** `null` = nowy adres. */
  addressId: number | null;
  request: ClientAddressRequest;
}

/**
 * Dodanie (`POST`) albo edycja (`PUT`) adresu klienta. Po sukcesie adres jest od razu widoczny w danych klienta,
 * a szczegóły i listy (zawierają adresy) są odświeżane z backendu.
 */
export function useSaveClientAddress(clientId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ addressId, request }: SaveAddressVariables) =>
      addressId === null
        ? createClientAddress(clientId, request)
        : updateClientAddress(clientId, addressId, request),
    onSuccess: (saved, { addressId }) => {
      queryClient.setQueryData<Client>(
        clientKeys.detail(clientId),
        (client) =>
          client && {
            ...client,
            addresses:
              addressId === null
                ? [...client.addresses, saved]
                : client.addresses.map((address) => (address.id === saved.id ? saved : address)),
          },
      );
      void queryClient.invalidateQueries({ queryKey: clientKeys.detail(clientId) });
      void queryClient.invalidateQueries({ queryKey: clientKeys.lists() });
    },
  });
}
