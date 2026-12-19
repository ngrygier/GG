import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/useToast';
import { TASK_STATUS_LABELS } from '../format';
import { useChangeTaskStatus } from '../hooks/useTasks';
import type { Task, TaskScope, TaskStatus } from '../types';
import formStyles from './Form.module.scss';
import styles from './TaskStatusControl.module.scss';

interface StatusAction {
  status: TaskStatus;
  label: string;
}

/** Właściciel ustawia dowolny status; pracownik może tylko rozpocząć albo zakończyć własne zadanie. */
function getActions(scope: TaskScope, current: TaskStatus): StatusAction[] {
  if (scope === 'all') {
    return (['TO_DO', 'IN_PROGRESS', 'DONE'] as const)
      .filter((status) => status !== current)
      .map((status) => ({ status, label: TASK_STATUS_LABELS[status] }));
  }
  const start: StatusAction = { status: 'IN_PROGRESS', label: 'Rozpocznij zadanie' };
  const complete: StatusAction = { status: 'DONE', label: 'Oznacz jako zakończone' };
  return current === 'TO_DO' ? [start, complete] : current === 'IN_PROGRESS' ? [complete] : [];
}

function describeError(error: unknown): string {
  if (isApiError(error) && error.isConflict) {
    return 'To zadanie jest już zakończone i nie można go ponownie rozpocząć.';
  }
  if (isApiError(error) && error.isNotFound) {
    return 'To zadanie zostało usunięte albo przypisane innej osobie.';
  }
  return getErrorMessage(error);
}

export function TaskStatusControl({ task, scope }: { task: Task; scope: TaskScope }) {
  const { session } = useAuth();
  const showToast = useToast();
  const changeStatus = useChangeTaskStatus(scope);
  const canChange = hasPermission(
    session,
    scope === 'all' ? Permissions.TASK_UPDATE : Permissions.TASK_COMPLETE,
  );
  const actions = canChange ? getActions(scope, task.status) : [];

  if (actions.length === 0) {
    return null;
  }

  return (
    <div className={styles.control}>
      {scope === 'all' && <span className={styles.label}>Zmień status na:</span>}
      {actions.map((action) => (
        <Button
          key={action.status}
          variant={scope === 'my' && action.status === 'DONE' ? 'dark' : 'ghost'}
          disabled={changeStatus.isPending}
          onClick={() =>
            changeStatus.mutate(
              { id: task.id, status: action.status },
              {
                onSuccess: (updated) =>
                  showToast(`Status zadania: ${TASK_STATUS_LABELS[updated.status]}.`),
              },
            )
          }
        >
          {action.label}
        </Button>
      ))}
      {changeStatus.isError && (
        <p className={formStyles.formError} role="alert">
          {describeError(changeStatus.error)}
        </p>
      )}
    </div>
  );
}
