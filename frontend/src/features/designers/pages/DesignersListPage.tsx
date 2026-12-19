import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { useSearchText } from '@/hooks/useSearchText';
import { DESIGNERS_PAGE_SIZE, filterByKind, toDesignersPage } from '../api';
import { DesignersListState } from '../components/DesignersListState';
import { DesignersTable } from '../components/DesignersTable';
import { DesignersToolbar } from '../components/DesignersToolbar';
import { useDesignerListParams } from '../hooks/useDesignerListParams';
import { useDesigners } from '../hooks/useDesigners';
import type { DesignersNavigationState } from '../navigation';
import styles from './DesignersListPage.module.scss';

/** Lista projektantów z wyszukiwarką, filtrem rodzaju, sortowaniem i stroną zapisanymi w adresie URL. */
export function DesignersListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.DESIGNER_CREATE);
  const listUrl = location.pathname + location.search;
  const navigationState: DesignersNavigationState = { from: listUrl };
  const { filters, page, setFilters, setPage } = useDesignerListParams();
  const { q, type, sort } = filters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const designersQuery = useDesigners({ q, sort });
  const designersPage = useMemo(
    () => designersQuery.data && toDesignersPage(filterByKind(designersQuery.data, type), page),
    [designersQuery.data, type, page],
  );
  const designers = designersPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. usunięto ostatniego projektanta na niej) - przejście na ostatnią dostępną.
  const lastPage = Math.max((designersPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    designersPage !== undefined && !designersQuery.isPlaceholderData && page > lastPage;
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

  const showRows = !designersQuery.isPending && !designersQuery.error && designers.length > 0;
  const placeholder = showRows ? undefined : (
    <DesignersListState
      isPending={designersQuery.isPending || isPageMissing}
      error={designersQuery.error}
      hasFilters={Boolean(q ?? type)}
      onRetry={() => void designersQuery.refetch()}
      onClearFilters={() => setFilters({ sort })}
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
        <h1 ref={titleRef} className={styles.title}>
          Lista projektantów
        </h1>

        <DesignersToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          sort={sort}
          onSortChange={(next) => setFilters({ ...filters, sort: next })}
          kind={type}
          onKindChange={(next) => setFilters({ ...filters, type: next })}
        />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <DesignersTable
            designers={designers}
            listUrl={listUrl}
            placeholder={placeholder}
            isStale={designersQuery.isPlaceholderData}
          />
        </div>

        {showRows && designersPage && (
          <Pagination
            itemsLabel="Projektanci"
            page={page}
            size={DESIGNERS_PAGE_SIZE}
            totalPages={designersPage.totalPages}
            totalElements={designersPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
