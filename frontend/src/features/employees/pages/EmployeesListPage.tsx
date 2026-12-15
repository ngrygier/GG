import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSearchText } from '@/hooks/useSearchText';
import { EmployeesListState } from '../components/EmployeesListState';
import { EmployeesTable } from '../components/EmployeesTable';
import { EmployeesToolbar } from '../components/EmployeesToolbar';
import { searchEmployees } from '../employeeFilters';
import { useEmployeeListParams } from '../hooks/useEmployeeListParams';
import { useEmployees } from '../hooks/useEmployees';
import type { EmployeesNavigationState } from '../navigation';
import styles from './EmployeesListPage.module.scss';

/** Lista pracowników (`GET /api/employees`) z wyszukiwarką i filtrem stanowiska zapisanymi w adresie URL. */
export function EmployeesListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canCreate = hasPermission(session, Permissions.EMPLOYEE_CREATE);
  const listUrl = location.pathname + location.search;
  const { filters, setFilters } = useEmployeeListParams();

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(filters.q, commitQuery);

  const employeesQuery = useEmployees(filters.position);
  const employees = useMemo(
    () => searchEmployees(employeesQuery.data ?? [], filters.q),
    [employeesQuery.data, filters.q],
  );

  const showRows = !employeesQuery.error && employees.length > 0;
  const placeholder = showRows ? undefined : (
    <EmployeesListState
      isPending={employeesQuery.isPending}
      error={employeesQuery.error}
      hasFilters={filters.q !== undefined || filters.position !== undefined}
      onRetry={() => void employeesQuery.refetch()}
      onClearFilters={() => setFilters({})}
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
        <h1 className={styles.title}>Lista pracowników</h1>

        <EmployeesToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          position={filters.position}
          onPositionChange={(position) => setFilters({ ...filters, position })}
        />

        <EmployeesTable
          employees={employees}
          listUrl={listUrl}
          placeholder={placeholder}
          isStale={employeesQuery.isPlaceholderData}
        />
      </Card>
    </>
  );
}
