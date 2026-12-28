import { useQuery } from '@tanstack/react-query';
import { fetchAllClients, fetchOfferAuthor, fetchOfferClient } from '../api';
import { toClientOptions } from '../format';
import { offerKeys } from '../queryKeys';

/** Klient oferty - `OfferResponseDTO` zawiera tylko `clientId`, więc dane pobiera `GET /api/clients/{id}`. */
export function useOfferClient(id: number) {
  return useQuery({
    queryKey: offerKeys.client(id),
    queryFn: ({ signal }) => fetchOfferClient(id, signal),
  });
}

/** Klienci do pola wyboru w formularzu i filtrach. */
export function useClientOptions() {
  return useQuery({
    queryKey: offerKeys.clientOptions(),
    queryFn: ({ signal }) => fetchAllClients(signal),
    select: toClientOptions,
  });
}

/** Autor oferty; `null` = pracownik został usunięty. */
export function useOfferAuthor(id: number | null) {
  return useQuery({
    queryKey: offerKeys.author(id ?? 0),
    queryFn: ({ signal }) => fetchOfferAuthor(id as number, signal),
    enabled: id !== null,
  });
}
