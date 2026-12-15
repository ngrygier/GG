import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSearchText } from '@/hooks/useSearchText';
import { DesignersListState } from '../components/DesignersListState';
import { DesignersTable } from '../components/DesignersTable';
import { DesignersToolbar } from '../components/DesignersToolbar';
import { countFilters } from '../designerFilters';
import { useDesignerListParams } from '../hooks/useDesignerListParams';
import { useDesigners } from '../hooks/useDesigners';
import type { DesignersNavigationState } from '../navigation';
import styles from './DesignersListPage.module.scss';

/** Lista projektantów z wyszukiwarką i filtrami zapisanymi w adresie URL. */
export function DesignersListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.DESIGNER_CREATE);
  const listUrl = location.pathname + location.search;
  const navigationState: DesignersNavigationState = { from: listUrl };
  const { filters, setFilters } = useDesignerListParams();
  const { q, ...fieldFilters } = filters;
  const hasFieldFilters = countFilters(fieldFilters) > 0;

  // Backend nie łączy wyszukiwania z filtrami pól: wpisanie tekstu zastępuje filtry, a filtry - tekst.
  const commitQuery = useCallback(
    // Zastąpione filtry zostają w historii, żeby dało się do nich wrócić przyciskiem "wstecz".
    (query: string | undefined) => setFilters({ q: query }, { replace: !hasFieldFilters }),
    [setFilters, hasFieldFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const designersQuery = useDesigners(filters);
  const designers = designersQuery.data ?? [];
  const clearAllFilters = () => setFilters({});

  const showRows = !designersQuery.isPending && !designersQuery.error && designers.length > 0;
  const placeholder = showRows ? undefined : (
    <DesignersListState
      isPending={designersQuery.isPending}
      error={designersQuery.error}
      hasFilters={countFilters(filters) > 0}
      onRetry={() => void designersQuery.refetch()}
      onClearFilters={clearAllFilters}
    />
  );

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus size={14} strokeWidth={2.25} />}
          disabled={!canCreate}
          title={canCreate ? undefined : 'Brak uprawnień do dodawania projektantów'}
          onClick={() => navigate(paths.designerNew, { state: navigationState })}
        >
          Utwórz
        </Button>
      </PageActions>

      <Card grow>
        <h1 className={styles.title}>Lista projektantów</h1>

        <DesignersToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          fieldFilters={fieldFilters}
          onApplyFilters={setFilters}
          onClearFilters={clearAllFilters}
        />

        <DesignersTable
          designers={designers}
          listUrl={listUrl}
          placeholder={placeholder}
          isStale={designersQuery.isPlaceholderData}
        />
      </Card>
    </>
  );
}
