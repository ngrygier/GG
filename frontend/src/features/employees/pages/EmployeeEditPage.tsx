import { useLocation, useNavigate, useParams } from 'react-router';
import { employeePath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { parseEntityId } from '@/utils/entityId';
import { DeleteEmployeeSection } from '../components/DeleteEmployeeSection';
import { EmployeeForm } from '../components/EmployeeForm';
import { EmployeeQueryState } from '../components/EmployeeQueryState';
import { SystemAccessSection } from '../components/SystemAccessSection';
import {
  toFormValues,
  toSubmitResult,
  toUpdateRequest,
  type EmployeeFormValues,
} from '../employeeForm';
import { getEmployeeName } from '../format';
import { useEmployee } from '../hooks/useEmployee';
import { useUpdateEmployee } from '../hooks/useUpdateEmployee';
import { getListBackTarget, isFromProfile, type EmployeesNavigationState } from '../navigation';
import styles from './EmployeeFormPage.module.scss';

/** Edycja danych pracownika (`PUT /api/employees/{id}`) i usuwanie (`DELETE`). */
export function EmployeeEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();

  const employeeId = parseEntityId(id);
  const listBackTo = getListBackTarget(location.state);
  const profileState: EmployeesNavigationState = { from: listBackTo };
  const employeeQuery = useEmployee(employeeId);
  const updateEmployeeMutation = useUpdateEmployee();
  const employee = employeeQuery.data;
  // Backend nigdy nie pozwala usunąć właściciela (409), więc nie proponujemy tej operacji.
  const canDelete =
    hasPermission(session, Permissions.EMPLOYEE_DELETE) && employee?.position !== 'OWNER';
  // `sub` tokenu to `users.user_id` - porównanie z kontem pracownika wskazuje własny profil.
  const isOwnAccount =
    employee !== undefined && session?.claims.subject === String(employee.userId);

  /** Krok wstecz, jeśli edycję otwarto z profilu (bez dublowania wpisów w historii). */
  const returnToProfile = (targetId: number) => {
    if (isFromProfile(location.state)) {
      navigate(-1);
    } else {
      navigate(employeePath(targetId), { replace: true, state: profileState });
    }
  };

  const handleSubmit = async (targetId: number, values: EmployeeFormValues) => {
    try {
      await updateEmployeeMutation.mutateAsync({ id: targetId, request: toUpdateRequest(values) });
      returnToProfile(targetId);
      return undefined;
    } catch (error) {
      return toSubmitResult(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      {employeeId !== null && (
        <BackLink to={employeePath(employeeId)} state={profileState}>
          Powrót do profilu pracownika
        </BackLink>
      )}
      {employee ? (
        <>
          <header className={styles.header}>
            <h1 className={styles.title}>Edycja pracownika</h1>
            <p className={styles.meta}>{getEmployeeName(employee)}</p>
          </header>
          <EmployeeForm
            key={employee.id}
            initialValues={toFormValues(employee)}
            submitLabel="Zapisz zmiany"
            onSubmit={(values) => handleSubmit(employee.id, values)}
            onCancel={() => returnToProfile(employee.id)}
            extraSections={<SystemAccessSection employee={employee} isOwnAccount={isOwnAccount} />}
          />
          {canDelete && (
            <DeleteEmployeeSection
              employee={employee}
              onDeleted={() => navigate(listBackTo, { replace: true })}
            />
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
  );
}
