import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateDesigner } from '../api';
import { designerKeys } from '../queryKeys';
import type { DesignerRequest } from '../types';

interface UpdateDesignerVariables {
  id: number;
  request: DesignerRequest;
}

/** Edycja danych projektanta. Po sukcesie profil ma od razu nowe dane, a listy odświeżą się przy wyświetleniu. */
export function useUpdateDesigner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: UpdateDesignerVariables) => updateDesigner(id, request),
    onSuccess: (designer) => {
      queryClient.setQueryData(designerKeys.detail(designer.id), designer);
      void queryClient.invalidateQueries({ queryKey: designerKeys.lists() });
    },
  });
}
