import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { CLIENTS_PAGE_SIZE } from '../api';
import { countPanelFilters, hasAnyFilter, type PanelFilters } from '../clientFilters';
import { ClientsListState } from '../components/ClientsListState';
import { ClientsTable } from '../components/ClientsTable';
import { ClientsToolbar } from '../components/ClientsToolbar';
import { useClientListParams } from '../hooks/useClientListParams';
import { useClients } from '../hooks/useClients';
import { useSearchText } from '../hooks/useSearchText';
import type { ClientsNavigationState } from '../navigation';
import styles from './ClientsListPage.module.scss';

/** Lista klientów (`GET /api/clients`) z wyszukiwarką, filtrami, sortowaniem i stroną zapisanymi w adresie URL. */
export function ClientsListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.CLIENT_CREATE);
  const listUrl = location.pathname + location.search;
  const navigationState: ClientsNavigationState = { from: listUrl };
  const { filters, page, setFilters, setPage } = useClientListParams();
  const { q: _query, sort, ...panelFilters } = filters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(filters.q, commitQuery);

  const clientsQuery = useClients({ ...filters, page });
  const clientsPage = clientsQuery.data;
  const clients = clientsPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. usunięto ostatniego klienta na niej) - przejście na ostatnią dostępną.
  const lastPage = Math.max((clientsPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    clientsPage !== undefined && !clientsQuery.isPlaceholderData && page > lastPage;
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
  const hasFilters = hasAnyFilter(filters);

  const applyPanelFilters = (next: PanelFilters) => setFilters({ ...next, q: filters.q, sort });
  const clearPanelFilters = () => setFilters({ q: filters.q, sort });
  const clearAllFilters = () => setFilters({ sort });
  const resetList = () => setFilters({});
  const changeSort = (next: string) => setFilters({ ...filters, sort: next });

  const showRows = !clientsQuery.isPending && !clientsQuery.error && clients.length > 0;
  const placeholder = showRows ? undefined : (
    <ClientsListState
      isPending={clientsQuery.isPending || isPageMissing}
      error={clientsQuery.error}
      hasFilters={hasFilters}
      onRetry={() => void clientsQuery.refetch()}
      onClearFilters={clearAllFilters}
      onReset={resetList}
    />
  );

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus size={14} strokeWidth={2.25} />}
          disabled={!canCreate}
          title={canCreate ? undefined : 'Brak uprawnień do dodawania klientów'}
          onClick={() => navigate(paths.clientNew, { state: navigationState })}
        >
          Utwórz
        </Button>
      </PageActions>

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista klientów
        </h1>

        <ClientsToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          sort={sort}
          onSortChange={changeSort}
          panelFilters={panelFilters}
          activePanelFilters={countPanelFilters(filters)}
          onApplyFilters={applyPanelFilters}
          onClearFilters={clearPanelFilters}
        />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <ClientsTable
            clients={clients}
            listUrl={listUrl}
            placeholder={placeholder}
            isStale={clientsQuery.isPlaceholderData}
          />
        </div>

        {showRows && clientsPage && (
          <Pagination
            itemsLabel="Klienci"
            page={page}
            size={CLIENTS_PAGE_SIZE}
            totalPages={clientsPage.totalPages}
            totalElements={clientsPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
