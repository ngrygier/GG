import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteDesigner } from '../api';
import { designerKeys } from '../queryKeys';

/**
 * Usunięcie projektanta. Po sukcesie:
 *  - listy są usuwane z cache (żaden widok ich teraz nie obserwuje) - lista pobierze się od nowa bez
 *    mignięcia usuniętym projektantem,
 *  - szczegóły są tylko oznaczane jako nieaktualne (bez pobierania) - otwarta jeszcze strona edycji nie wyśle
 *    zbędnego zapytania; ponowne wejście na profil pobierze dane i pokaże "Nie znaleziono projektanta".
 */
export function useDeleteDesigner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteDesigner(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: designerKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: designerKeys.detail(id),
        refetchType: 'none',
      });
    },
  });
}
