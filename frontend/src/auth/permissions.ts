import type { AuthSession } from './types';

/** Uprawnienia używane przez frontend - nazwy z enumu `pl.gg.crm.enums.Permission` backendu. */
export const Permissions = {
  CLIENT_READ: 'CLIENT_READ',
  CLIENT_CREATE: 'CLIENT_CREATE',
  CLIENT_UPDATE: 'CLIENT_UPDATE',
  CLIENT_DELETE: 'CLIENT_DELETE',
  DESIGNER_READ: 'DESIGNER_READ',
  DESIGNER_CREATE: 'DESIGNER_CREATE',
  DESIGNER_UPDATE: 'DESIGNER_UPDATE',
  DESIGNER_DELETE: 'DESIGNER_DELETE',
  EMPLOYEE_READ: 'EMPLOYEE_READ',
  EMPLOYEE_CREATE: 'EMPLOYEE_CREATE',
  EMPLOYEE_UPDATE: 'EMPLOYEE_UPDATE',
  EMPLOYEE_DELETE: 'EMPLOYEE_DELETE',
  TASK_VIEW_ALL: 'TASK_VIEW_ALL',
} as const;

export type PermissionName = (typeof Permissions)[keyof typeof Permissions];

export function hasPermission(session: AuthSession | null, permission: PermissionName): boolean {
  return session?.claims.permissions.includes(permission) ?? false;
}

/** Nazwy ról z `pl.gg.crm.enums.EmployeeRole` -> etykiety w interfejsie. */
const ROLE_LABELS: Readonly<Record<string, string>> = {
  OWNER: 'Administrator',
  OFFICE_WORKER: 'Pracownik biura',
  PRODUCTION_WORKER: 'Pracownik produkcji',
};

export function getRoleLabel(roles: readonly string[]): string {
  const role = roles[0];
  return role ? (ROLE_LABELS[role] ?? role) : '';
}
