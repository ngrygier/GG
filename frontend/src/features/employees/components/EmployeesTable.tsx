import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { employeePath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { getEmployeeName, getPositionLabel } from '../format';
import type { EmployeesNavigationState } from '../navigation';
import type { Employee } from '../types';
import styles from './EmployeesTable.module.scss';

interface EmployeesTableProps {
  employees: readonly Employee[];
  /** Adres bieżącej listy (z filtrami) - profil wraca do niego linkiem "Powrót do listy pracowników". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function EmployeesTable({ employees, listUrl, placeholder, isStale }: EmployeesTableProps) {
  const navigate = useNavigate();
  const linkState: EmployeesNavigationState = { from: listUrl };

  const columns: DataTableColumn<Employee>[] = [
    {
      key: 'name',
      header: 'Pracownik',
      render: (employee) => (
        <Link to={employeePath(employee.id)} state={linkState} className={styles.nameLink}>
          {getEmployeeName(employee)}
        </Link>
      ),
    },
    {
      key: 'position',
      header: 'Stanowisko',
      render: (employee) => getPositionLabel(employee.position),
    },
  ];

  return (
    <DataTable
      caption="Lista pracowników"
      columns={columns}
      rows={employees}
      getRowKey={(employee) => employee.id}
      onRowActivate={(employee) => navigate(employeePath(employee.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
      compact
    />
  );
}
