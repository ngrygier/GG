import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { fetchProject, fetchProjects, updateProject, updateProjectStatus } from '../api';
import { CONTRACTS_QUERY_PREFIX, projectKeys, TASKS_QUERY_PREFIX } from '../queryKeys';
import type {
  Project,
  ProjectListParams,
  ProjectStatusRequest,
  ProjectUpdateRequest,
} from '../types';

/** Strona listy projektów. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useProjects(params: ProjectListParams) {
  return useQuery({
    queryKey: projectKeys.list(params),
    queryFn: ({ signal }) => fetchProjects(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProject(id: number | null) {
  return useQuery({
    queryKey: projectKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchProject(id as number, signal),
    enabled: id !== null,
  });
}

/**
 * Zapisany projekt trafia do cache szczegółów; listy projektów, umowy (pokazują projekt) i zadania (nazwa
 * projektu) są odświeżane.
 */
function storeProject(queryClient: QueryClient, project: Project): void {
  queryClient.setQueryData(projectKeys.detail(project.id), project);
  void queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: CONTRACTS_QUERY_PREFIX });
  void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_PREFIX });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ProjectUpdateRequest }) =>
      updateProject(id, request),
    onSuccess: (project) => storeProject(queryClient, project),
  });
}

/** Zmiana statusu i opcjonalnie terminu (`PATCH`) - pozostałe pola zostają bez zmian. */
export function useUpdateProjectStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ProjectStatusRequest }) =>
      updateProjectStatus(id, request),
    onSuccess: (project) => storeProject(queryClient, project),
  });
}
