import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchProjectTasks, fetchProjectTaskSummary } from '../api';
import { projectKeys } from '../queryKeys';
import type { ProjectTaskScope, ProjectTaskStatus } from '../types';

/** Strona zadań projektu; przy zmianie strony lub statusu poprzednie wyniki zostają do czasu odpowiedzi. */
export function useProjectTasks(
  projectId: number,
  scope: ProjectTaskScope,
  status: ProjectTaskStatus | undefined,
  page: number,
) {
  return useQuery({
    queryKey: projectKeys.taskList(projectId, scope, status, page),
    queryFn: ({ signal }) => fetchProjectTasks(scope, projectId, status, page, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProjectTaskSummary(projectId: number, scope: ProjectTaskScope) {
  return useQuery({
    queryKey: projectKeys.taskSummary(projectId, scope),
    queryFn: ({ signal }) => fetchProjectTaskSummary(scope, projectId, signal),
  });
}
