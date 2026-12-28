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
import { useSearchText } from '@/hooks/useSearchText';
import { OFFERS_PAGE_SIZE } from '../api';
import { OffersListState } from '../components/OffersListState';
import { OffersTable } from '../components/OffersTable';
import { OffersToolbar } from '../components/OffersToolbar';
import { useOfferListParams } from '../hooks/useOfferListParams';
import { useOffers } from '../hooks/useOffers';
import type { OffersNavigationState } from '../navigation';
import { countFilters } from '../offerFilters';
import styles from './OffersListPage.module.scss';

/** Lista ofert (`GET /api/offers`) z wyszukiwarką, filtrami i stroną zapisanymi w adresie URL. */
export function OffersListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.OFFER_CREATE);
  const navigationState: OffersNavigationState = { from: location.pathname + location.search };
  const { filters, page, setFilters, setPage } = useOfferListParams();
  const { q, ...panelFilters } = filters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const offersQuery = useOffers({ ...filters, page });
  const offersPage = offersQuery.data;
  const offers = offersPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. usunięto ostatnią ofertę na niej) - przejście na ostatnią dostępną.
  const lastPage = Math.max((offersPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    offersPage !== undefined && !offersQuery.isPlaceholderData && page > lastPage;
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

  const showRows = !offersQuery.error && offers.length > 0;
  const placeholder = showRows ? undefined : (
    <OffersListState
      isPending={offersQuery.isPending || isPageMissing}
      error={offersQuery.error}
      hasFilters={countFilters(filters) > 0}
      onRetry={() => void offersQuery.refetch()}
      onClearFilters={() => setFilters({})}
    />
  );

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus size={14} strokeWidth={2.25} />}
          disabled={!canCreate}
          title={canCreate ? undefined : 'Brak uprawnień do tworzenia ofert'}
          onClick={() => navigate(paths.offerNew, { state: navigationState })}
        >
          Utwórz
        </Button>
      </PageActions>

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista ofert
        </h1>

        <OffersToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          panelFilters={panelFilters}
          onApplyFilters={(next) => setFilters({ ...next, q })}
        />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <OffersTable
            offers={offers}
            listUrl={navigationState.from}
            placeholder={placeholder}
            isStale={offersQuery.isPlaceholderData}
          />
        </div>

        {showRows && offersPage && (
          <Pagination
            itemsLabel="Oferty"
            page={page}
            size={OFFERS_PAGE_SIZE}
            totalPages={offersPage.totalPages}
            totalElements={offersPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
