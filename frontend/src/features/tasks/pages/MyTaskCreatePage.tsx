import { useLocation, useNavigate } from 'react-router';
import { paths } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { TaskForm } from '../components/TaskForm';
import { EMPTY_TASK_FORM, toMyTaskRequest, toSubmitFailure, type TaskFormValues } from '../forms';
import { useCreateMyTask } from '../hooks/useTasks';
import { getListBackTarget } from '../navigation';
import styles from './DetailPage.module.scss';

/**
 * Dodawanie własnego zadania (`POST /api/tasks/my`). Bez wyboru pracowników - przypisanym zostaje zalogowany
 * pracownik. Po zapisie - powrót do listy "Moich zadań".
 */
export function MyTaskCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state, paths.myTasks);
  const createMyTask = useCreateMyTask();

  const handleSubmit = async (values: TaskFormValues) => {
    try {
      await createMyTask.mutateAsync(toMyTaskRequest(values));
      showToast('Zadanie zostało dodane.');
      // replace: "wstecz" z listy nie wraca do wypełnionego formularza.
      navigate(backTo, { replace: true });
      return undefined;
    } catch (error) {
      return toSubmitFailure<TaskFormValues>(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do moich zadań</BackLink>
      <h1 className={styles.title}>Nowe zadanie</h1>
      <TaskForm
        initialValues={EMPTY_TASK_FORM}
        submitLabel="Zapisz zadanie"
        withEmployees={false}
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
