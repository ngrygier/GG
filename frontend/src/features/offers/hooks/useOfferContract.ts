import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContractFromOffer, fetchOfferContract } from '../api';
import { offerKeys } from '../queryKeys';

/** Umowa powiązana z ofertą (`null` - brak). Pobierana tylko z uprawnieniem `CONTRACT_READ`. */
export function useOfferContract(offerId: number, enabled: boolean) {
  return useQuery({
    queryKey: offerKeys.contract(offerId),
    queryFn: ({ signal }) => fetchOfferContract(offerId, signal),
    enabled,
  });
}

/** "Utwórz umowę" z zaakceptowanej oferty; nowa umowa od razu trafia do cache powiązania. */
export function useCreateContractFromOffer(offerId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contractNumber: string) => createContractFromOffer(offerId, { contractNumber }),
    onSuccess: (contract) => queryClient.setQueryData(offerKeys.contract(offerId), contract),
  });
}
