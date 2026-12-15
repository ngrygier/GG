import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteClient } from '../api';
import { clientKeys } from '../queryKeys';

/**
 * Usunięcie klienta. Po sukcesie:
 *  - listy są usuwane z cache (żaden widok ich teraz nie obserwuje) - lista pobierze się od nowa bez
 *    mignięcia usuniętym klientem,
 *  - szczegóły są tylko oznaczane jako nieaktualne (bez pobierania) - otwarta jeszcze strona edycji nie wyśle
 *    zbędnego zapytania; ponowne wejście na profil pobierze dane i pokaże "Nie znaleziono klienta".
 */
export function useDeleteClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteClient(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: clientKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: clientKeys.detail(id), refetchType: 'none' });
    },
  });
}
