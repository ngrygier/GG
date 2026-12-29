import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { useSearchText } from '@/hooks/useSearchText';
import { PROJECTS_PAGE_SIZE } from '../api';
import { CreateProjectButton } from '../components/CreateProjectButton';
import { ProjectStatusTabs } from '../components/ProjectStatusTabs';
import { ProjectsListState } from '../components/ProjectsListState';
import { ProjectsTable } from '../components/ProjectsTable';
import { ProjectsToolbar } from '../components/ProjectsToolbar';
import { useClientNames } from '../hooks/useClientNames';
import { useProjectListParams } from '../hooks/useProjectListParams';
import { useProjects } from '../hooks/useProjects';
import { countFilters } from '../projectFilters';
import styles from './ProjectsListPage.module.scss';

/**
 * Strona główna modułu Projekty (`GET /api/projects`) według projektu graficznego: zakładki statusów
 * z przyciskiem "Utwórz", wyszukiwarka z filtrami i tabela. Filtry, kolejność i strona są w adresie URL.
 */
export function ProjectsListPage() {
  const location = useLocation();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.PROJECT_CREATE);
  const listUrl = location.pathname + location.search;
  const { filters, page, setFilters, setPage } = useProjectListParams();
  const { q, status, ...panelFilters } = filters;
  const { getClientName, clientOptions } = useClientNames();

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const projectsQuery = useProjects({ ...filters, page });
  const projectsPage = projectsQuery.data;
  const projects = projectsPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. po zmianie danych) - przejście na ostatnią dostępną.
  const lastPage = Math.max((projectsPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    projectsPage !== undefined && !projectsQuery.isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (isPageMissing) {
      setPage(lastPage, { replace: true });
    }
  }, [isPageMissing, lastPage, setPage]);

  const changePage = (next: number) => {
    setPage(next);
    // Przyciski są pod tabelą - nową stronę pokazujemy od początku.
    titleRef.current?.scrollIntoView({ block: 'center' });
  };

  const showRows = !projectsQuery.error && projects.length > 0;
  const placeholder = showRows ? undefined : (
    <ProjectsListState
      isPending={projectsQuery.isPending || isPageMissing}
      error={projectsQuery.error}
      hasFilters={countFilters(filters) > 0}
      onRetry={() => void projectsQuery.refetch()}
      onClearFilters={() => setFilters({ sort: filters.sort })}
    />
  );

  return (
    <>
      <ProjectStatusTabs
        value={status}
        onChange={(next) => setFilters({ ...filters, status: next })}
        action={canCreate && <CreateProjectButton />}
      />

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista projektów
        </h1>

        <ProjectsToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          panelFilters={panelFilters}
          clientOptions={clientOptions}
          onApplyFilters={(next) => setFilters({ ...next, q, status })}
        />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <ProjectsTable
            projects={projects}
            getClientName={getClientName}
            listUrl={listUrl}
            placeholder={placeholder}
            isStale={projectsQuery.isPlaceholderData}
          />
        </div>

        {showRows && projectsPage && projectsPage.totalPages > 1 && (
          <Pagination
            itemsLabel="Projekty"
            page={page}
            size={PROJECTS_PAGE_SIZE}
            totalPages={projectsPage.totalPages}
            totalElements={projectsPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
