import { useQuery } from '@tanstack/react-query';
import { fetchEmployeeOpenTasks, fetchEmployeeTaskSummary } from '../api';
import { employeeKeys } from '../queryKeys';

/** Ile najbliższych zadań pokazuje profil. */
const OPEN_TASKS_LIMIT = 5;

/** Podsumowanie i najbliższe niezakończone zadania pracownika. Tylko dla użytkownika z `TASK_VIEW_ALL`. */
export function useEmployeeTasks(employeeId: number) {
  return useQuery({
    queryKey: employeeKeys.tasks(employeeId),
    queryFn: async ({ signal }) => {
      const [summary, openTasks] = await Promise.all([
        fetchEmployeeTaskSummary(employeeId, signal),
        fetchEmployeeOpenTasks(employeeId, OPEN_TASKS_LIMIT, signal),
      ]);
      return { summary, openTasks };
    },
  });
}
