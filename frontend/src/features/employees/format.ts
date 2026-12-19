import { getRoleLabel } from '@/auth/permissions';
import { EMPLOYEE_POSITIONS, type Employee, type EmployeePosition } from './types';

export function getEmployeeName(employee: Pick<Employee, 'firstName' | 'lastName'>): string {
  return `${employee.firstName} ${employee.lastName}`.trim();
}

/** Stanowisko to rola w systemie (`EmployeeRole`), więc ma tę samą etykietę co w menu użytkownika. */
export function getPositionLabel(position: EmployeePosition): string {
  return getRoleLabel([position]);
}

/** Opcje pola wyboru stanowiska (formularz i filtry). */
export const POSITION_OPTIONS = EMPLOYEE_POSITIONS.map((position) => ({
  value: position,
  label: getPositionLabel(position),
}));
