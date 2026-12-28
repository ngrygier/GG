import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { employeeKeys } from '@/features/employees/queryKeys';
import {
  changeTaskStatus,
  createMyTask,
  createTask,
  deleteTask,
  fetchTask,
  fetchTasks,
  fetchTaskSummary,
  updateTask,
} from '../api';
import { taskKeys } from '../queryKeys';
import type {
  Task,
  TaskListFilters,
  TaskRequest,
  TaskScope,
  TaskStatus,
  TaskSummaryFilters,
} from '../types';

/** Strona listy zadań. Przy zmianie filtrów poprzednie wyniki zostają widoczne do czasu odpowiedzi. */
export function useTasks(scope: TaskScope, filters: TaskListFilters, page: number) {
  return useQuery({
    queryKey: taskKeys.list(scope, filters, page),
    queryFn: ({ signal }) => fetchTasks(scope, filters, page, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTaskSummary(scope: TaskScope, filters: TaskSummaryFilters) {
  return useQuery({
    queryKey: taskKeys.summary(scope, filters),
    queryFn: ({ signal }) => fetchTaskSummary(scope, filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTask(scope: TaskScope, id: number | null) {
  return useQuery({
    queryKey: taskKeys.detail(scope, id ?? 0),
    queryFn: ({ signal }) => fetchTask(scope, id as number, signal),
    enabled: id !== null,
  });
}

/**
 * Zapisane zadanie trafia do cache szczegółów, a listy, liczby na kafelkach i zadania w profilach pracowników
 * (zmiana przypisanych dotyczy kilku profili naraz) są odświeżane.
 */
function storeTask(queryClient: QueryClient, scope: TaskScope, task: Task): void {
  queryClient.setQueryData(taskKeys.detail(scope, task.id), task);
  void queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: taskKeys.summaries() });
  void queryClient.invalidateQueries({ queryKey: employeeKeys.allTasks() });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTask,
    onSuccess: (task) => storeTask(queryClient, 'all', task),
  });
}

/** Nowe zadanie w "Moich zadaniach" (`POST /api/tasks/my`). */
export function useCreateMyTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMyTask,
    onSuccess: (task) => storeTask(queryClient, 'my', task),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: TaskRequest }) => updateTask(id, request),
    onSuccess: (task) => storeTask(queryClient, 'all', task),
  });
}

export function useChangeTaskStatus(scope: TaskScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      changeTaskStatus(scope, id, status),
    onSuccess: (task) => storeTask(queryClient, scope, task),
  });
}

/**
 * Usunięcie zadania (ze strony szczegółów). Listy znikają z cache, żeby nie mignęło na nich usunięte zadanie;
 * szczegóły są tylko oznaczane jako nieaktualne, bo otwarta jeszcze strona wysłałaby zapytanie kończące się 404.
 */
export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTask,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: taskKeys.lists() });
      queryClient.removeQueries({ queryKey: taskKeys.summaries() });
      void queryClient.invalidateQueries({ queryKey: employeeKeys.allTasks() });
      void queryClient.invalidateQueries({
        queryKey: taskKeys.detail('all', id),
        refetchType: 'none',
      });
    },
  });
}
