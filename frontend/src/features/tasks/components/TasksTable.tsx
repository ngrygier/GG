import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { taskPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EMPTY_VALUE, formatDateTime } from '../dateTime';
import { getPersonName } from '../format';
import type { ListNavigationState } from '../navigation';
import type { PersonRef, Task } from '../types';
import { TaskStatusBadge } from './TaskStatusBadge';
import styles from './TasksTable.module.scss';

/** Ilu przypisanych widać w komórce; pozostali są pod "+N" (pełna lista w podpowiedzi i dla czytników). */
const VISIBLE_EMPLOYEES = 2;

function EmployeesCell({ employees }: { employees: readonly PersonRef[] }) {
  if (employees.length === 0) {
    return EMPTY_VALUE;
  }
  const names = employees.map(getPersonName);
  const visible = names.slice(0, VISIBLE_EMPLOYEES);
  const hidden = names.slice(VISIBLE_EMPLOYEES);

  return (
    <span className={styles.text}>
      {visible.join(', ')}
      {hidden.length > 0 && (
        <>
          {' '}
          <span className={styles.more} title={names.join(', ')} aria-hidden="true">
            +{hidden.length}
          </span>
          <span className={styles.hidden}>, {hidden.join(', ')}</span>
        </>
      )}
    </span>
  );
}

interface TasksTableProps {
  tasks: readonly Task[];
  /** Adres bieżącej listy (z filtrami) - szczegóły wracają do niego. */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
  /** Adres szczegółów zadania - domyślnie w zakładce "Zadania" (`/tasks/{id}`). */
  detailsPath?: (id: number) => string;
}

export function TasksTable({
  tasks,
  listUrl,
  placeholder,
  isStale,
  detailsPath = taskPath,
}: TasksTableProps) {
  const navigate = useNavigate();
  const linkState: ListNavigationState = { from: listUrl };

  const columns: DataTableColumn<Task>[] = [
    {
      key: 'name',
      header: 'Zadanie',
      render: (task) => (
        <Link to={detailsPath(task.id)} state={linkState} className={styles.nameLink}>
          {task.name}
        </Link>
      ),
    },
    {
      key: 'project',
      header: 'Projekt',
      render: (task) => <span className={styles.text}>{task.project?.name ?? EMPTY_VALUE}</span>,
    },
    {
      key: 'deadline',
      header: 'Termin',
      render: (task) => (
        <span className={styles.date}>
          {task.deadline ? formatDateTime(task.deadline) : EMPTY_VALUE}
        </span>
      ),
    },
    {
      key: 'employees',
      header: 'Pracownicy',
      render: (task) => <EmployeesCell employees={task.employees} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (task) => <TaskStatusBadge status={task.status} />,
    },
  ];

  return (
    <DataTable
      caption="Lista zadań"
      columns={columns}
      rows={tasks}
      getRowKey={(task) => task.id}
      onRowActivate={(task) => navigate(detailsPath(task.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
