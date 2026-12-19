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
import { EMPLOYEES_PAGE_SIZE } from '../api';
import { EmployeesListState } from '../components/EmployeesListState';
import { EmployeesTable } from '../components/EmployeesTable';
import { EmployeesToolbar } from '../components/EmployeesToolbar';
import { useEmployeeListParams } from '../hooks/useEmployeeListParams';
import { useEmployees } from '../hooks/useEmployees';
import type { EmployeesNavigationState } from '../navigation';
import styles from './EmployeesListPage.module.scss';

/** Lista pracowników (`GET /api/employees`) z wyszukiwarką, filtrem stanowiska, sortowaniem i stroną zapisanymi w adresie URL. */
export function EmployeesListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.EMPLOYEE_CREATE);
  const listUrl = location.pathname + location.search;
  const { filters, page, setFilters, setPage } = useEmployeeListParams();

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(filters.q, commitQuery);

  const employeesQuery = useEmployees({ ...filters, page });
  const employeesPage = employeesQuery.data;
  const employees = employeesPage?.content ?? [];
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Strona z adresu już nie istnieje (np. usunięto ostatnią osobę na niej) - przejście na ostatnią dostępną.
  const lastPage = Math.max((employeesPage?.totalPages ?? 0) - 1, 0);
  const isPageMissing =
    employeesPage !== undefined && !employeesQuery.isPlaceholderData && page > lastPage;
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

  const showRows = !employeesQuery.error && employees.length > 0;
  const placeholder = showRows ? undefined : (
    <EmployeesListState
      isPending={employeesQuery.isPending || isPageMissing}
      error={employeesQuery.error}
      hasFilters={filters.q !== undefined || filters.position !== undefined}
      onRetry={() => void employeesQuery.refetch()}
      onClearFilters={() => setFilters({ sort: filters.sort })}
    />
  );

  const openCreate = () => {
    const state: EmployeesNavigationState = { from: listUrl };
    navigate(paths.employeeNew, { state });
  };

  return (
    <>
      {canCreate && (
        <PageActions>
          <Button icon={<Plus size={14} strokeWidth={2.25} />} onClick={openCreate}>
            Utwórz
          </Button>
        </PageActions>
      )}

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista pracowników
        </h1>

        <EmployeesToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          sort={filters.sort}
          onSortChange={(sort) => setFilters({ ...filters, sort })}
          position={filters.position}
          onPositionChange={(position) => setFilters({ ...filters, position })}
        />

        {/* key: nowa strona zaczyna się od góry także wtedy, gdy w niskim oknie przewija się sama tabela. */}
        <div key={page} className={styles.tableArea}>
          <EmployeesTable
            employees={employees}
            listUrl={listUrl}
            placeholder={placeholder}
            isStale={employeesQuery.isPlaceholderData}
          />
        </div>

        {showRows && employeesPage && (
          <Pagination
            itemsLabel="Pracownicy"
            page={page}
            size={EMPLOYEES_PAGE_SIZE}
            totalPages={employeesPage.totalPages}
            totalElements={employeesPage.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>
    </>
  );
}
