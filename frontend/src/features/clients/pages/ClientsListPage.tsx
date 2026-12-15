import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { countPanelFilters, hasAnyFilter, type PanelFilters } from '../clientFilters';
import { ClientsListState } from '../components/ClientsListState';
import { ClientsTable } from '../components/ClientsTable';
import { ClientsToolbar } from '../components/ClientsToolbar';
import { useClientListParams } from '../hooks/useClientListParams';
import { useClients } from '../hooks/useClients';
import { useSearchText } from '../hooks/useSearchText';
import type { ClientsNavigationState } from '../navigation';
import styles from './ClientsListPage.module.scss';

/** Lista klientów (`GET /api/clients`) z wyszukiwarką i filtrami zapisanymi w adresie URL. */
export function ClientsListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.CLIENT_CREATE);
  const listUrl = location.pathname + location.search;
  const navigationState: ClientsNavigationState = { from: listUrl };
  const { filters, setFilters } = useClientListParams();
  const { q: _query, ...panelFilters } = filters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(filters.q, commitQuery);

  const clientsQuery = useClients(filters);
  const clients = clientsQuery.data ?? [];
  const hasFilters = hasAnyFilter(filters);

  const applyPanelFilters = (next: PanelFilters) => setFilters({ ...next, q: filters.q });
  const clearPanelFilters = () => setFilters({ q: filters.q });
  const clearAllFilters = () => setFilters({});

  const showRows = !clientsQuery.isPending && !clientsQuery.error && clients.length > 0;
  const placeholder = showRows ? undefined : (
    <ClientsListState
      isPending={clientsQuery.isPending}
      error={clientsQuery.error}
      hasFilters={hasFilters}
      onRetry={() => void clientsQuery.refetch()}
      onClearFilters={clearAllFilters}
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
        <h1 className={styles.title}>Lista klientów</h1>

        <ClientsToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          panelFilters={panelFilters}
          activePanelFilters={countPanelFilters(filters)}
          onApplyFilters={applyPanelFilters}
          onClearFilters={clearPanelFilters}
        />

        <ClientsTable
          clients={clients}
          listUrl={listUrl}
          placeholder={placeholder}
          isStale={clientsQuery.isPlaceholderData}
        />
      </Card>
    </>
  );
}
