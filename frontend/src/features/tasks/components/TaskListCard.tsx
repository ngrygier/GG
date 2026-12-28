import { useCallback, useRef } from 'react';
import { useLocation } from 'react-router';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { useSearchText } from '@/hooks/useSearchText';
import { PAGE_SIZE } from '../api';
import { countFilters } from '../filters';
import { useExistingPage } from '../hooks/useExistingPage';
import { useListParams } from '../hooks/useListParams';
import { useTasks, useTaskSummary } from '../hooks/useTasks';
import type { TaskListFilters, TaskScope } from '../types';
import styles from '../pages/ListPage.module.scss';
import { ListState } from './ListState';
import { ListToolbar } from './ListToolbar';
import { TaskFiltersPanel } from './TaskFiltersPanel';
import { TasksTable } from './TasksTable';
import { TaskStatusTiles } from './TaskStatusTiles';

const LIST_TEXTS = {
  loading: 'Ładowanie zadań…',
  empty: 'Brak zadań',
  noResults: 'Żadne zadanie nie pasuje do wyszukiwania lub wybranych filtrów.',
  forbidden:
    'Konto może nie mieć powiązanego profilu pracownika. Skontaktuj się z administratorem.',
};

interface TaskListCardProps {
  scope: TaskScope;
  /** Filtry z adresu URL - stała referencja (funkcja spoza komponentu). */
  parseFilters: (params: URLSearchParams) => TaskListFilters;
  emptyDescription: string;
  /** Adres szczegółów zadania z tej listy. */
  detailsPath?: (id: number) => string;
}

/**
 * Lista zadań z wyszukiwarką, filtrami, kafelkami statusów i paginacją. Filtry i strona są w adresie URL.
 * Wspólna dla zakładki "Zadania" i "Moich zadań".
 */
export function TaskListCard({
  scope,
  parseFilters,
  emptyDescription,
  detailsPath,
}: TaskListCardProps) {
  const location = useLocation();
  const listUrl = location.pathname + location.search;

  const { filters, page, setFilters, setPage } = useListParams(parseFilters);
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
      texts={{ ...LIST_TEXTS, emptyDescription }}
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
          listUrl={listUrl}
          placeholder={placeholder}
          isStale={tasksQuery.isPlaceholderData}
          detailsPath={detailsPath}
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
  );
}
