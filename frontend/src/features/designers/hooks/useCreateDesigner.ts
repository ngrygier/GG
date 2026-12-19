import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDesigner } from '../api';
import { designerKeys } from '../queryKeys';

/**
 * Dodanie projektanta. Po sukcesie: profil nowego projektanta trafia do cache (otwiera się od razu),
 * a listy są oznaczane jako nieaktualne i odświeżą się przy następnym wyświetleniu.
 */
export function useCreateDesigner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDesigner,
    onSuccess: (designer) => {
      queryClient.setQueryData(designerKeys.detail(designer.id), designer);
      void queryClient.invalidateQueries({ queryKey: designerKeys.lists() });
    },
  });
}
