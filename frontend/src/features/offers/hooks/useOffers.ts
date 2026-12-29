import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  createOffer,
  deleteOffer,
  fetchOffer,
  fetchOffers,
  updateOffer,
  updateOfferStatus,
} from '../api';
import { offerKeys } from '../queryKeys';
import type { Offer, OfferListParams, OfferRequest, OfferStatus } from '../types';

/** Strona listy ofert. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useOffers(params: OfferListParams) {
  return useQuery({
    queryKey: offerKeys.list(params),
    queryFn: ({ signal }) => fetchOffers(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useOffer(id: number | null) {
  return useQuery({
    queryKey: offerKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchOffer(id as number, signal),
    enabled: id !== null,
  });
}

/** Zapisana oferta trafia do cache szczegółów, a listy są odświeżane. */
function storeOffer(queryClient: QueryClient, offer: Offer): void {
  queryClient.setQueryData(offerKeys.detail(offer.id), offer);
  void queryClient.invalidateQueries({ queryKey: offerKeys.lists() });
}

export function useCreateOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOffer,
    onSuccess: (offer) => storeOffer(queryClient, offer),
  });
}

export function useUpdateOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: OfferRequest }) =>
      updateOffer(id, request),
    onSuccess: (offer) => storeOffer(queryClient, offer),
  });
}

/** Zmiana samego statusu (`PATCH`) - deadline i pozostałe pola zostają bez zmian. */
export function useUpdateOfferStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: OfferStatus }) =>
      updateOfferStatus(id, { status }),
    onSuccess: (offer) => storeOffer(queryClient, offer),
  });
}

/**
 * Usunięcie oferty. Listy znikają z cache, żeby nie mignęła na nich usunięta oferta; szczegóły są tylko
 * oznaczane jako nieaktualne, bo otwarta jeszcze strona wysłałaby zapytanie kończące się 404.
 */
export function useDeleteOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteOffer,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: offerKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: offerKeys.detail(id), refetchType: 'none' });
    },
  });
}
