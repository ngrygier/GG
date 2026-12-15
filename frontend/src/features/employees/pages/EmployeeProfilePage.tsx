import { useLocation, useNavigate, useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { employeeEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { parseEntityId } from '@/utils/entityId';
import { DeleteEmployeeButton } from '../components/DeleteEmployeeButton';
import { EmployeeDetails } from '../components/EmployeeDetails';
import { EmployeeQueryState } from '../components/EmployeeQueryState';
import { EmployeeTasksSection } from '../components/EmployeeTasksSection';
import { getEmployeeName, getPositionLabel } from '../format';
import { useEmployee } from '../hooks/useEmployee';
import { getListBackTarget, type EmployeesNavigationState } from '../navigation';
import styles from './EmployeeProfilePage.module.scss';

/** Profil pracownika (`GET /api/employees/{id}`) z edycją i usuwaniem zależnie od uprawnień. */
export function EmployeeProfilePage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();

  const employeeId = parseEntityId(id);
  const listBackTo = getListBackTarget(location.state);
  const employeeQuery = useEmployee(employeeId);
  // Po usunięciu przez inną osobę odświeżenie zwraca 404, a w cache zostają stare dane - wtedy ich nie pokazujemy.
  const isGone = isApiError(employeeQuery.error) && employeeQuery.error.isNotFound;
  const employee = isGone ? undefined : employeeQuery.data;

  const canEdit = hasPermission(session, Permissions.EMPLOYEE_UPDATE);
  // Backend nigdy nie pozwala usunąć właściciela (409), więc nie proponujemy tej operacji.
  const canDelete =
    hasPermission(session, Permissions.EMPLOYEE_DELETE) && employee?.position !== 'OWNER';

  const openEdit = (targetId: number) => {
    const state: EmployeesNavigationState = { from: listBackTo, fromProfile: true };
    navigate(employeeEditPath(targetId), { state });
  };

  return (
    <>
      {employee && (canEdit || canDelete) && (
        <PageActions>
          {canDelete && (
            <DeleteEmployeeButton
              employee={employee}
              onDeleted={() => navigate(listBackTo, { replace: true })}
            />
          )}
          {canEdit && <Button onClick={() => openEdit(employee.id)}>Edytuj pracownika</Button>}
        </PageActions>
      )}

      <Card grow className={styles.card}>
        <BackLink to={listBackTo}>Powrót do listy pracowników</BackLink>
        {employee ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.name}>{getEmployeeName(employee)}</h1>
              <p className={styles.position}>{getPositionLabel(employee.position)}</p>
            </header>
            <EmployeeDetails employee={employee} />
            {hasPermission(session, Permissions.TASK_VIEW_ALL) && (
              <EmployeeTasksSection employeeId={employee.id} />
            )}
          </>
        ) : (
          <EmployeeQueryState
            validId={employeeId !== null}
            error={employeeQuery.error}
            onRetry={() => void employeeQuery.refetch()}
          />
        )}
      </Card>
    </>
  );
}
