import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { taskPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EMPTY_VALUE, formatDateTime } from '../dateTime';
import { getPersonName } from '../format';
import type { ListNavigationState } from '../navigation';
import type { Task } from '../types';
import { TaskStatusBadge } from './TaskStatusBadge';
import styles from './TasksTable.module.scss';

interface TasksTableProps {
  tasks: readonly Task[];
  /** Adres bieżącej listy (z filtrami) - szczegóły wracają do niego. */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function TasksTable({ tasks, listUrl, placeholder, isStale }: TasksTableProps) {
  const navigate = useNavigate();
  const linkState: ListNavigationState = { from: listUrl };

  const columns: DataTableColumn<Task>[] = [
    {
      key: 'name',
      header: 'Zadanie',
      render: (task) => (
        <Link to={taskPath(task.id)} state={linkState} className={styles.nameLink}>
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
      key: 'employee',
      header: 'Pracownik',
      render: (task) => (task.employee ? getPersonName(task.employee) : EMPTY_VALUE),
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
      onRowActivate={(task) => navigate(taskPath(task.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
