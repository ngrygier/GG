import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncement,
  fetchAnnouncements,
  updateAnnouncement,
} from '../api';
import { announcementKeys } from '../queryKeys';
import type { AnnouncementListFilters, AnnouncementRequest } from '../types';

/** Strona listy ogłoszeń. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useAnnouncements(filters: AnnouncementListFilters, page: number) {
  return useQuery({
    queryKey: announcementKeys.list(filters, page),
    queryFn: ({ signal }) => fetchAnnouncements(filters, page, signal),
    placeholderData: keepPreviousData,
  });
}

export function useAnnouncement(id: number | null) {
  return useQuery({
    queryKey: announcementKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchAnnouncement(id as number, signal),
    enabled: id !== null,
  });
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: announcementKeys.lists() });
    },
  });
}

export function useUpdateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: AnnouncementRequest }) =>
      updateAnnouncement(id, request),
    onSuccess: (announcement) => {
      queryClient.setQueryData(announcementKeys.detail(announcement.id), announcement);
      void queryClient.invalidateQueries({ queryKey: announcementKeys.lists() });
    },
  });
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAnnouncement,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: announcementKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: announcementKeys.lists() });
    },
  });
}
