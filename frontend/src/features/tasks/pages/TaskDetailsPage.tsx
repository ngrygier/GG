import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { CalendarClock, CalendarPlus, CircleCheck, FolderOpen, Trash2, Users } from 'lucide-react';
import { isApiError } from '@/api/ApiError';
import { paths, taskEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { useToast } from '@/components/ui/useToast';
import { DeleteDialog } from '../components/DeleteDialog';
import { DetailState } from '../components/DetailState';
import { TaskStatusBadge } from '../components/TaskStatusBadge';
import { TaskStatusControl } from '../components/TaskStatusControl';
import { formatDateTime } from '../dateTime';
import { getPeopleNames, parseId } from '../format';
import { useDeleteTask, useTask } from '../hooks/useTasks';
import { useTaskScope } from '../hooks/useTaskScope';
import { getListBackTarget, type ListNavigationState } from '../navigation';
import type { Task } from '../types';
import styles from './DetailPage.module.scss';

function TaskInfo({ task }: { task: Task }) {
  return (
    <div className={styles.tiles}>
      <InfoTile
        icon={Users}
        label={task.employees.length > 1 ? 'Pracownicy' : 'Pracownik'}
        value={
          task.employees.length > 0
            ? getPeopleNames(task.employees)
            : 'Brak przypisanych pracowników'
        }
      />
      <InfoTile icon={FolderOpen} label="Projekt" value={task.project?.name ?? 'Bez projektu'} />
      <InfoTile
        icon={CalendarClock}
        label="Termin"
        value={task.deadline ? formatDateTime(task.deadline) : 'Bez terminu'}
      />
      <InfoTile icon={CalendarPlus} label="Utworzone" value={formatDateTime(task.createdAt)} />
      {task.completedAt && (
        <InfoTile icon={CircleCheck} label="Zakończone" value={formatDateTime(task.completedAt)} />
      )}
    </div>
  );
}

interface TaskDetailsPageProps {
  /**
   * Szczegóły otwarte z "Moich zadań": zawsze `/api/tasks/my/{id}` i zmiana statusu tylko naprzód
   * (`/start`, `/complete`). Backend nie ma tam edycji ani usuwania, więc tych akcji nie ma.
   */
  ownTasks?: boolean;
}

/** Szczegóły zadania z opisem i zmianą statusu; właściciel może je też edytować i usunąć. */
export function TaskDetailsPage({ ownTasks = false }: TaskDetailsPageProps) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const showToast = useToast();
  const tabScope = useTaskScope();
  const scope = ownTasks ? 'my' : tabScope;
  const taskId = parseId(id);
  const taskQuery = useTask(scope, taskId);
  const deleteTask = useDeleteTask();
  const [isDeleting, setIsDeleting] = useState(false);

  const backTo = getListBackTarget(location.state, ownTasks ? paths.myTasks : paths.tasks);
  const canEdit = !ownTasks && hasPermission(session, Permissions.TASK_UPDATE);
  const canDelete = !ownTasks && hasPermission(session, Permissions.TASK_DELETE);
  // Po odświeżeniu zadanie mogło zniknąć (404) - nie pokazujemy wtedy danych z cache.
  const isGone = isApiError(taskQuery.error) && taskQuery.error.isNotFound;
  const task = isGone ? undefined : taskQuery.data;

  const openEdit = (target: Task) => {
    const state: ListNavigationState = { from: backTo, fromDetails: true };
    navigate(taskEditPath(target.id), { state });
  };

  return (
    <>
      {task && (canEdit || canDelete) && (
        <PageActions>
          {canDelete && (
            <Button
              variant="danger"
              icon={<Trash2 size={14} />}
              onClick={() => setIsDeleting(true)}
            >
              Usuń zadanie
            </Button>
          )}
          {canEdit && <Button onClick={() => openEdit(task)}>Edytuj zadanie</Button>}
        </PageActions>
      )}

      <Card grow className={styles.card}>
        <BackLink to={backTo}>Powrót do listy zadań</BackLink>
        {task ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.name}>{task.name}</h1>
              <TaskStatusBadge status={task.status} />
            </header>
            <TaskStatusControl task={task} scope={scope} />
            <TaskInfo task={task} />
            <SectionCard title="Opis">
              <p className={styles.description}>{task.description || 'Brak opisu.'}</p>
            </SectionCard>
          </>
        ) : (
          <DetailState
            isInvalidId={taskId === null}
            error={taskQuery.error}
            loadingTitle="Ładowanie zadania…"
            notFoundTitle="Nie znaleziono zadania"
            notFoundDescription={
              scope === 'all'
                ? 'Zadanie nie istnieje lub zostało usunięte.'
                : 'Zadanie nie istnieje lub nie jest przypisane do Ciebie.'
            }
            onRetry={() => void taskQuery.refetch()}
          />
        )}
      </Card>

      {task && isDeleting && (
        <DeleteDialog
          title="Usunąć zadanie?"
          confirmLabel="Usuń zadanie"
          goneMessage="To zadanie zostało już usunięte."
          onDelete={() => deleteTask.mutateAsync(task.id)}
          onDeleted={(gone) => {
            if (!gone) {
              showToast('Zadanie zostało usunięte.');
            }
            navigate(backTo, { replace: true });
          }}
          onClose={() => setIsDeleting(false)}
        >
          <p>
            Zadanie <strong>{task.name}</strong> zostanie trwale usunięte. Tej operacji nie można
            cofnąć.
          </p>
        </DeleteDialog>
      )}
    </>
  );
}
