import { useMemo } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import type { PageResponse } from '@/api/types';
import { fetchProjectMessages, sendProjectMessage } from '../api';
import { projectKeys } from '../queryKeys';
import type { ProjectMessage } from '../types';

/**
 * Backend nie ma powiadomień na żywo (WebSocket) - czat odpytuje API co kilka sekund, tylko gdy karta
 * przeglądarki jest widoczna (domyślne zachowanie React Query).
 */
const POLL_INTERVAL_MS = 10_000;

type MessagePages = InfiniteData<PageResponse<ProjectMessage>, number>;

/**
 * Wiadomości czatu projektu. API zwraca strony od najnowszych; kolejne strony to starsze wiadomości
 * ("Wczytaj starsze"). Do widoku trafiają w kolejności chronologicznej, bez duplikatów (nowe wiadomości
 * przesuwają podział na strony między odświeżeniami).
 */
export function useProjectMessages(projectId: number) {
  const query = useInfiniteQuery({
    queryKey: projectKeys.messages(projectId),
    queryFn: ({ pageParam, signal }) => fetchProjectMessages(projectId, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    refetchInterval: POLL_INTERVAL_MS,
    staleTime: 0,
  });

  const pages = query.data?.pages;
  const messages = useMemo(() => {
    const byId = new Map<number, ProjectMessage>();
    for (const page of pages ?? []) {
      for (const message of page.content) {
        byId.set(message.id, message);
      }
    }
    // `id` pochodzi z sekwencji, więc rośnie z każdą wiadomością.
    return [...byId.values()].sort((a, b) => a.id - b.id);
  }, [pages]);

  return { ...query, messages };
}

/** Wysłana wiadomość od razu trafia na koniec czatu; potem lista jest odświeżana z serwera. */
export function useSendProjectMessage(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => sendProjectMessage(projectId, { content }),
    onSuccess: (message) => {
      queryClient.setQueryData<MessagePages>(projectKeys.messages(projectId), (data) => {
        const first = data?.pages[0];
        if (!data || !first) {
          return data;
        }
        const newest: PageResponse<ProjectMessage> = {
          ...first,
          content: [message, ...first.content],
        };
        return { ...data, pages: [newest, ...data.pages.slice(1)] };
      });
      void queryClient.invalidateQueries({ queryKey: projectKeys.messages(projectId) });
    },
  });
}
