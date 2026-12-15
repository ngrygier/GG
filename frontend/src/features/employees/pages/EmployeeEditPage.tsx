import { useLocation, useNavigate, useParams } from 'react-router';
import { employeePath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { parseEntityId } from '@/utils/entityId';
import { EmployeeForm } from '../components/EmployeeForm';
import { EmployeeQueryState } from '../components/EmployeeQueryState';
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

/** Edycja danych pracownika (`PUT /api/employees/{id}`). */
export function EmployeeEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const employeeId = parseEntityId(id);
  const profileState: EmployeesNavigationState = { from: getListBackTarget(location.state) };
  const employeeQuery = useEmployee(employeeId);
  const updateEmployeeMutation = useUpdateEmployee();
  const employee = employeeQuery.data;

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
          />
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
