import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteOfferAttachment, fetchOfferAttachments } from '../api';
import { uploadAttachmentFiles } from '../attachmentFiles';
import { offerKeys } from '../queryKeys';

/** Załączniki oferty (bez treści plików). */
export function useOfferAttachments(offerId: number) {
  return useQuery({
    queryKey: offerKeys.attachments(offerId),
    queryFn: ({ signal }) => fetchOfferAttachments(offerId, signal),
  });
}

/**
 * Wysłanie kilku plików do oferty (po kolei). Id oferty jest parametrem, bo przy tworzeniu poznajemy je dopiero
 * po zapisie. Wynik zawiera listę plików, których nie udało się dodać; lista załączników jest odświeżana zawsze.
 */
export function useUploadOfferAttachments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ offerId, files }: { offerId: number; files: readonly File[] }) =>
      uploadAttachmentFiles(offerId, files),
    onSettled: (_result, _error, { offerId }) =>
      queryClient.invalidateQueries({ queryKey: offerKeys.attachments(offerId) }),
  });
}

export function useDeleteOfferAttachment(offerId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: number) => deleteOfferAttachment(offerId, attachmentId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: offerKeys.attachments(offerId) }),
  });
}
