import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { projectPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import type { ProjectsNavigationState } from '../navigation';
import type { Project } from '../types';
import { ProjectStatusBadge } from './ProjectStatusBadge';
import styles from './ProjectsTable.module.scss';

interface ProjectsTableProps {
  projects: readonly Project[];
  /** Nazwa klienta po id (bez `CLIENT_READ` - numer klienta). */
  getClientName: (clientId: number) => string;
  /** Adres bieżącej listy (z filtrami) - szczegóły wracają do niego przyciskiem "Powrót do listy". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

/** Tabela z projektu graficznego: Status, Klient, Zamówienie (nazwa projektu). Wiersz otwiera szczegóły. */
export function ProjectsTable({
  projects,
  getClientName,
  listUrl,
  placeholder,
  isStale,
}: ProjectsTableProps) {
  const navigate = useNavigate();
  const linkState: ProjectsNavigationState = { from: listUrl };

  const columns: DataTableColumn<Project>[] = [
    {
      key: 'status',
      header: 'Status',
      render: (project) => <ProjectStatusBadge status={project.status} />,
    },
    {
      key: 'client',
      header: 'Klient',
      render: (project) => <span className={styles.text}>{getClientName(project.clientId)}</span>,
    },
    {
      key: 'projectName',
      header: 'Zamówienie',
      render: (project) => (
        <Link to={projectPath(project.id)} state={linkState} className={styles.link}>
          {project.projectName}
        </Link>
      ),
    },
  ];

  return (
    <div className={styles.table}>
      <DataTable
        caption="Lista projektów"
        columns={columns}
        rows={projects}
        getRowKey={(project) => project.id}
        onRowActivate={(project) => navigate(projectPath(project.id), { state: linkState })}
        placeholder={placeholder}
        isStale={isStale}
        compact
      />
    </div>
  );
}
