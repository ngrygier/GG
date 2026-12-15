import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { employeePath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { EmployeeCredentials } from '../components/EmployeeCredentials';
import { EmployeeForm } from '../components/EmployeeForm';
import {
  EMPTY_EMPLOYEE_FORM,
  toCreateRequest,
  toSubmitResult,
  type EmployeeFormValues,
} from '../employeeForm';
import { getEmployeeName } from '../format';
import { useCreateEmployee } from '../hooks/useCreateEmployee';
import { getListBackTarget, type EmployeesNavigationState } from '../navigation';
import type { EmployeeCreated } from '../types';
import styles from './EmployeeFormPage.module.scss';

/** Dodawanie pracownika (`POST /api/employees`). Po zapisie - dane logowania, a potem profil. */
export function EmployeeCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = getListBackTarget(location.state);
  const createEmployeeMutation = useCreateEmployee();
  const [created, setCreated] = useState<EmployeeCreated | null>(null);

  const handleSubmit = async (values: EmployeeFormValues) => {
    try {
      setCreated(await createEmployeeMutation.mutateAsync(toCreateRequest(values)));
      return undefined;
    } catch (error) {
      return toSubmitResult(error);
    }
  };

  if (created) {
    const state: EmployeesNavigationState = { from: backTo };
    return (
      <Card grow className={styles.card}>
        <header className={styles.header}>
          <h1 className={styles.title}>Pracownik został dodany</h1>
          <p className={styles.meta}>{getEmployeeName(created.employee)}</p>
        </header>
        <EmployeeCredentials
          created={created}
          // replace: przycisk "wstecz" z profilu wraca do listy, a nie do formularza.
          onContinue={() => navigate(employeePath(created.employee.id), { replace: true, state })}
        />
      </Card>
    );
  }

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy pracowników</BackLink>
      <h1 className={styles.title}>Nowy pracownik</h1>
      <EmployeeForm
        initialValues={EMPTY_EMPLOYEE_FORM}
        submitLabel="Zapisz pracownika"
        withEmail
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
