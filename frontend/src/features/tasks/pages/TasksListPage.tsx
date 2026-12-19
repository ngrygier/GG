import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { useSearchText } from '@/hooks/useSearchText';
import { PAGE_SIZE } from '../api';
import { ListState } from '../components/ListState';
import { ListToolbar } from '../components/ListToolbar';
import { ModuleHeader } from '../components/ModuleHeader';
import { TaskFiltersPanel } from '../components/TaskFiltersPanel';
import { TasksTable } from '../components/TasksTable';
import { TaskStatusTiles } from '../components/TaskStatusTiles';
import { countFilters, parseMyTaskFilters, parseTaskFilters } from '../filters';
import { useExistingPage } from '../hooks/useExistingPage';
import { useListParams } from '../hooks/useListParams';
import { useTasks, useTaskSummary } from '../hooks/useTasks';
import { useTaskScope } from '../hooks/useTaskScope';
import type { ListNavigationState } from '../navigation';
import styles from './ListPage.module.scss';

const LIST_TEXTS = {
  loading: 'Ładowanie zadań…',
  empty: 'Brak zadań',
  noResults: 'Żadne zadanie nie pasuje do wyszukiwania lub wybranych filtrów.',
  forbidden:
    'Konto może nie mieć powiązanego profilu pracownika. Skontaktuj się z administratorem.',
};

/** Zakładka "Zadania": właściciel widzi wszystkie zadania, pozostali tylko przypisane do siebie. */
export function TasksListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const scope = useTaskScope();
  const canCreate = hasPermission(session, Permissions.TASK_CREATE);
  const navigationState: ListNavigationState = { from: location.pathname + location.search };

  const { filters, page, setFilters, setPage } = useListParams(
    scope === 'all' ? parseTaskFilters : parseMyTaskFilters,
  );
  const { status, ...summaryFilters } = filters;
  const { q, ...panelFilters } = summaryFilters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const tasksQuery = useTasks(scope, filters, page);
  const summaryQuery = useTaskSummary(scope, summaryFilters);
  const tasks = tasksQuery.data?.content ?? [];
  const isPageMissing = useExistingPage(
    tasksQuery.data,
    tasksQuery.isPlaceholderData,
    page,
    setPage,
  );
  const titleRef = useRef<HTMLHeadingElement>(null);

  const changePage = (next: number) => {
    setPage(next);
    titleRef.current?.scrollIntoView({ block: 'center' });
  };

  const showRows = !tasksQuery.error && tasks.length > 0;
  const placeholder = showRows ? undefined : (
    <ListState
      texts={{
        ...LIST_TEXTS,
        emptyDescription:
          scope === 'all'
            ? 'W systemie nie ma jeszcze żadnych zadań.'
            : 'Nie masz przypisanych żadnych zadań.',
      }}
      isPending={tasksQuery.isPending || isPageMissing}
      error={tasksQuery.error}
      hasFilters={countFilters(filters) > 0}
      onRetry={() => {
        void tasksQuery.refetch();
        void summaryQuery.refetch();
      }}
      onClearFilters={() => setFilters({})}
    />
  );

  return (
    <>
      <ModuleHeader
        action={
          <Button
            icon={<Plus size={14} strokeWidth={2.25} />}
            disabled={!canCreate}
            title={canCreate ? undefined : 'Brak uprawnień do dodawania zadań'}
            onClick={() => navigate(paths.taskNew, { state: navigationState })}
          >
            Dodaj zadanie
          </Button>
        }
      />

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista zadań
        </h1>

        <ListToolbar
          searchLabel="Szukaj zadania"
          searchText={searchText}
          onSearchChange={setSearchText}
          filtersLabel="Filtry listy zadań"
          activeFilters={countFilters(panelFilters)}
          renderFilters={(close) => (
            <TaskFiltersPanel
              value={panelFilters}
              withEmployee={scope === 'all'}
              onApply={(next) => {
                setFilters({ ...next, q, status });
                close();
              }}
            />
          )}
        />

        <TaskStatusTiles
          summary={summaryQuery.error ? undefined : summaryQuery.data}
          value={status}
          onChange={(next) => setFilters({ ...filters, status: next })}
        />

        <div className={styles.listArea}>
          <TasksTable
            tasks={tasks}
            listUrl={navigationState.from}
            placeholder={placeholder}
            isStale={tasksQuery.isPlaceholderData}
          />
        </div>

        {showRows && tasksQuery.data && (
          <Pagination
            itemsLabel="Zadania"
            page={page}
            size={PAGE_SIZE}
            totalPages={tasksQuery.data.totalPages}
            totalElements={tasksQuery.data.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
