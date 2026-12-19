import { useLocation, useNavigate, useParams } from 'react-router';
import { paths, taskPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { DetailState } from '../components/DetailState';
import { TaskForm } from '../components/TaskForm';
import { toSubmitFailure, toTaskFormValues, toTaskRequest, type TaskFormValues } from '../forms';
import { getPersonName, parseId } from '../format';
import { useTask, useUpdateTask } from '../hooks/useTasks';
import { getListBackTarget, isFromDetails, type ListNavigationState } from '../navigation';
import type { Task } from '../types';
import styles from './DetailPage.module.scss';

/** Edycja zadania (`PUT /api/tasks/{id}`). Status zmienia się osobno, na stronie szczegółów. */
export function TaskEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const taskId = parseId(id);
  // `TASK_UPDATE` ma tylko właściciel, więc zawsze zakres `all`.
  const taskQuery = useTask('all', taskId);
  const updateTask = useUpdateTask();
  const backTo = getListBackTarget(location.state, paths.tasks);
  const detailsState: ListNavigationState = { from: backTo };

  const returnToDetails = (task: Task) => {
    if (isFromDetails(location.state)) {
      navigate(-1);
    } else {
      navigate(taskPath(task.id), { replace: true, state: detailsState });
    }
  };

  const save = async (task: Task, values: TaskFormValues) => {
    try {
      await updateTask.mutateAsync({ id: task.id, request: toTaskRequest(values, task.deadline) });
      showToast('Zadanie zostało zapisane.');
      returnToDetails(task);
      return undefined;
    } catch (error) {
      return toSubmitFailure<TaskFormValues>(error);
    }
  };

  const task = taskQuery.data;

  return (
    <Card grow className={styles.card}>
      {taskId !== null && (
        <BackLink to={taskPath(taskId)} state={detailsState}>
          Powrót do zadania
        </BackLink>
      )}
      {task ? (
        <>
          <h1 className={styles.title}>Edycja zadania</h1>
          <TaskForm
            key={task.id}
            initialValues={toTaskFormValues(task)}
            submitLabel="Zapisz zmiany"
            employeeLabel={task.employee ? getPersonName(task.employee) : undefined}
            projectLabel={task.project?.name}
            onSubmit={(values) => save(task, values)}
            onCancel={() => returnToDetails(task)}
          />
        </>
      ) : (
        <DetailState
          isInvalidId={taskId === null}
          error={taskQuery.error}
          loadingTitle="Ładowanie zadania…"
          notFoundTitle="Nie znaleziono zadania"
          notFoundDescription="Zadanie nie istnieje lub zostało usunięte."
          onRetry={() => void taskQuery.refetch()}
        />
      )}
    </Card>
  );
}
