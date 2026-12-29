import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { getErrorMessage } from '@/api/errorMessages';
import { paths, taskPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Pagination } from '@/components/ui/Pagination';
import { StateMessage } from '@/components/ui/StateMessage';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cx } from '@/utils/cx';
import { EMPTY_VALUE } from '@/utils/format';
import { PROJECT_TASKS_PAGE_SIZE } from '../api';
import { formatDateTime, getPersonName, TASK_STATUS_LABELS, TASK_STATUS_TONES } from '../format';
import { useProjectTasks, useProjectTaskSummary } from '../hooks/useProjectTasks';
import type {
  ProjectTask,
  ProjectTaskScope,
  ProjectTaskStatus,
  ProjectTaskSummary,
} from '../types';
import { Notice } from './Notice';
import styles from './ProjectTasks.module.scss';

const TILES: readonly {
  status?: ProjectTaskStatus;
  label: string;
  count: keyof ProjectTaskSummary;
}[] = [
  { label: 'Wszystkie', count: 'total' },
  { status: 'TO_DO', label: TASK_STATUS_LABELS.TO_DO, count: 'todo' },
  { status: 'IN_PROGRESS', label: TASK_STATUS_LABELS.IN_PROGRESS, count: 'inProgress' },
  { status: 'DONE', label: TASK_STATUS_LABELS.DONE, count: 'done' },
];

/** Postęp realizacji zadań projektu: liczby w statusach (kliknięcie filtruje listę) i pasek ukończenia. */
function TaskProgress({
  summary,
  value,
  onChange,
}: {
  summary: ProjectTaskSummary | undefined;
  value: ProjectTaskStatus | undefined;
  onChange: (status: ProjectTaskStatus | undefined) => void;
}) {
  const percent =
    summary && summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;

  return (
    <div className={styles.progress}>
      <div className={styles.tiles} role="group" aria-label="Filtr statusu zadań projektu">
        {TILES.map((tile) => {
          const selected = tile.status === value;
          return (
            <button
              key={tile.label}
              type="button"
              aria-pressed={selected}
              className={cx(styles.tile, selected && styles.selected)}
              onClick={() => onChange(tile.status)}
            >
              <span className={styles.tileLabel}>{tile.label}</span>
              <span className={styles.tileCount}>
                {summary ? summary[tile.count] : EMPTY_VALUE}
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.bar}>
        <div className={styles.barHeader}>
          <span>Realizacja zadań</span>
          <span className={styles.barValue}>
            {summary ? `${summary.done} z ${summary.total} (${percent}%)` : EMPTY_VALUE}
          </span>
        </div>
        <div
          className={styles.track}
          role="progressbar"
          aria-label="Ukończone zadania projektu"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={styles.fill} style={{ width: `${percent}%` }} />
        </div>
      </div>
    </div>
  );
}

function EmployeesCell({ task }: { task: ProjectTask }) {
  if (task.employees.length === 0) {
    return EMPTY_VALUE;
  }
  return <span className={styles.text}>{task.employees.map(getPersonName).join(', ')}</span>;
}

function TasksList({ projectId, scope }: { projectId: number; scope: ProjectTaskScope }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ProjectTaskStatus | undefined>();
  const [page, setPage] = useState(0);
  const summaryQuery = useProjectTaskSummary(projectId, scope);
  const tasksQuery = useProjectTasks(projectId, scope, status, page);
  const tasksPage = tasksQuery.data;
  const tasks = tasksPage?.content ?? [];

  const columns: DataTableColumn<ProjectTask>[] = [
    {
      key: 'name',
      header: 'Zadanie',
      render: (task) => (
        <Link to={taskPath(task.id)} className={styles.link}>
          {task.name}
        </Link>
      ),
    },
    {
      key: 'deadline',
      header: 'Termin',
      render: (task) => (task.deadline ? formatDateTime(task.deadline) : EMPTY_VALUE),
    },
    {
      key: 'employees',
      header: 'Przypisani',
      render: (task) => <EmployeesCell task={task} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (task) => (
        <StatusBadge
          tone={TASK_STATUS_TONES[task.status]}
          label={TASK_STATUS_LABELS[task.status]}
        />
      ),
    },
  ];

  let placeholder;
  if (tasksQuery.error) {
    placeholder = (
      <StateMessage
        variant="error"
        title={getErrorMessage(tasksQuery.error)}
        action={
          <Button variant="ghost" onClick={() => void tasksQuery.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else if (tasksQuery.isPending) {
    placeholder = <StateMessage variant="loading" title="Ładowanie zadań…" />;
  } else if (tasks.length === 0) {
    placeholder = (
      <StateMessage
        variant="empty"
        title={status ? 'Brak zadań w tym statusie' : 'Brak zadań'}
        description={
          scope === 'my'
            ? 'Nie masz zadań przypisanych w tym projekcie.'
            : 'Do projektu nie przypisano jeszcze żadnych zadań.'
        }
      />
    );
  }

  return (
    <>
      <TaskProgress
        summary={summaryQuery.data}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setPage(0);
        }}
      />
      <DataTable
        caption="Zadania projektu"
        columns={columns}
        rows={tasks}
        getRowKey={(task) => task.id}
        onRowActivate={(task) => navigate(taskPath(task.id))}
        placeholder={placeholder}
        isStale={tasksQuery.isPlaceholderData}
      />
      {!placeholder && tasksPage && tasksPage.totalPages > 1 && (
        <Pagination
          itemsLabel="Zadania"
          page={page}
          size={PROJECT_TASKS_PAGE_SIZE}
          totalPages={tasksPage.totalPages}
          totalElements={tasksPage.totalElements}
          onPageChange={setPage}
        />
      )}
    </>
  );
}

/**
 * Zakładka "Zadania": zadania z modułu Zadania powiązane z projektem. Z `TASK_VIEW_ALL` - wszystkie
 * (`/api/tasks`, `/api/tasks/summary`), z samym `TASK_READ` - tylko własne (`/api/tasks/my`).
 */
export function ProjectTasks({ projectId }: { projectId: number }) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const canViewAll = hasPermission(session, Permissions.TASK_VIEW_ALL);
  const canReadOwn = hasPermission(session, Permissions.TASK_READ);
  const canCreate = hasPermission(session, Permissions.TASK_CREATE);

  if (!canViewAll && !canReadOwn) {
    return <Notice>Nie masz uprawnień do podglądu zadań.</Notice>;
  }
  const scope: ProjectTaskScope = canViewAll ? 'all' : 'my';

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <p className={styles.scope}>
          {scope === 'all'
            ? 'Wszystkie zadania powiązane z projektem.'
            : 'Twoje zadania w tym projekcie.'}
        </p>
        {canCreate && (
          <Button
            variant="ghost"
            icon={<Plus size={14} strokeWidth={2.25} />}
            title="Projekt wybierzesz w formularzu nowego zadania"
            onClick={() => navigate(paths.taskNew)}
          >
            Nowe zadanie
          </Button>
        )}
      </div>
      <TasksList projectId={projectId} scope={scope} />
    </div>
  );
}
