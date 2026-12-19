import { useLocation, useNavigate } from 'react-router';
import { paths, taskPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { TaskForm } from '../components/TaskForm';
import { EMPTY_TASK_FORM, toSubmitFailure, toTaskRequest, type TaskFormValues } from '../forms';
import { useCreateTask } from '../hooks/useTasks';
import { getListBackTarget, type ListNavigationState } from '../navigation';
import styles from './DetailPage.module.scss';

/** Dodawanie zadania (`POST /api/tasks`). Po zapisie - szczegóły nowego zadania. */
export function TaskCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state, paths.tasks);
  const createTask = useCreateTask();

  const handleSubmit = async (values: TaskFormValues) => {
    try {
      const task = await createTask.mutateAsync(toTaskRequest(values));
      const state: ListNavigationState = { from: backTo };
      showToast('Zadanie zostało dodane.');
      // replace: "wstecz" ze szczegółów wraca do listy, a nie do wypełnionego formularza.
      navigate(taskPath(task.id), { replace: true, state });
      return undefined;
    } catch (error) {
      return toSubmitFailure<TaskFormValues>(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy zadań</BackLink>
      <h1 className={styles.title}>Nowe zadanie</h1>
      <TaskForm
        initialValues={EMPTY_TASK_FORM}
        submitLabel="Zapisz zadanie"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
