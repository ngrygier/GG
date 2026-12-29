import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { FilePlus } from 'lucide-react';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { CONTRACTS_PAGE_SIZE } from '../api';
import { ContractStatusTabs } from '../components/ContractStatusTabs';
import { ContractsListState } from '../components/ContractsListState';
import { ContractsTable } from '../components/ContractsTable';
import { ContractsToolbar } from '../components/ContractsToolbar';
import { useContractListParams } from '../hooks/useContractListParams';
import { useContractList } from '../hooks/useContracts';
import { ACCEPTED_OFFERS_PATH } from '../navigation';
import styles from './ContractsListPage.module.scss';

/**
 * Lista umów (`GET /api/contracts`): filtr statusu nad tabelą, sortowanie i strona zapisane w adresie URL.
 * Umowy powstają wyłącznie z zaakceptowanych ofert, więc główna akcja prowadzi do modułu Oferty.
 */
export function ContractsListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreateFromOffer =
    hasPermission(session, Permissions.CONTRACT_CREATE) &&
    hasPermission(session, Permissions.OFFER_READ);
  const listUrl = location.pathname + location.search;
  const { sort, status, page, setSort, setStatus, setPage } = useContractListParams();

  const contractsQuery = useContractList({ page, sort, status });
  const contractsPage = contractsQuery.data;
  const contracts = contractsPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. usunięto ostatnią umowę na niej) - przejście na ostatnią dostępną.
  const lastPage = Math.max((contractsPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    contractsPage !== undefined && !contractsQuery.isPlaceholderData && page > lastPage;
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

  const showRows = !contractsQuery.error && contracts.length > 0;
  const placeholder = showRows ? undefined : (
    <ContractsListState
      isPending={contractsQuery.isPending || isPageMissing}
      error={contractsQuery.error}
      hasFilter={status !== undefined}
      onRetry={() => void contractsQuery.refetch()}
      onClearFilter={() => setStatus(undefined)}
    />
  );

  return (
    <>
      <ContractStatusTabs
        value={status}
        onChange={setStatus}
        action={
          canCreateFromOffer && (
            <Button
              icon={<FilePlus size={14} strokeWidth={2} />}
              title="Umowę tworzy się w szczegółach zaakceptowanej oferty"
              onClick={() => navigate(ACCEPTED_OFFERS_PATH)}
            >
              Utwórz z oferty
            </Button>
          )
        }
      />

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista umów
        </h1>

        <ContractsToolbar sort={sort} onSortChange={setSort} />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <ContractsTable
            contracts={contracts}
            listUrl={listUrl}
            placeholder={placeholder}
            isStale={contractsQuery.isPlaceholderData}
          />
        </div>

        {showRows && contractsPage && (
          <Pagination
            itemsLabel="Umowy"
            page={page}
            size={CONTRACTS_PAGE_SIZE}
            totalPages={contractsPage.totalPages}
            totalElements={contractsPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
