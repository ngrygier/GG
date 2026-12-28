import type { AccessTokenClaims, AuthSession } from './types';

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

  TASK_READ: 'TASK_READ',
  TASK_VIEW_ALL: 'TASK_VIEW_ALL',
  TASK_CREATE: 'TASK_CREATE',
  /** Dodanie zadania w "Moich zadaniach" (`POST /api/tasks/my`) - OWNER i OFFICE_WORKER. */
  TASK_CREATE_OWN: 'TASK_CREATE_OWN',
  TASK_UPDATE: 'TASK_UPDATE',
  TASK_COMPLETE: 'TASK_COMPLETE',
  TASK_DELETE: 'TASK_DELETE',

  ANNOUNCEMENT_READ: 'ANNOUNCEMENT_READ',
  ANNOUNCEMENT_CREATE: 'ANNOUNCEMENT_CREATE',
  ANNOUNCEMENT_UPDATE: 'ANNOUNCEMENT_UPDATE',
  ANNOUNCEMENT_DELETE: 'ANNOUNCEMENT_DELETE',

  PROJECT_READ: 'PROJECT_READ',
  PROJECT_CREATE: 'PROJECT_CREATE',
  PROJECT_UPDATE: 'PROJECT_UPDATE',

  OFFER_READ: 'OFFER_READ',
  OFFER_CREATE: 'OFFER_CREATE',
  OFFER_UPDATE: 'OFFER_UPDATE',

  CONTRACT_READ: 'CONTRACT_READ',
} as const;

export type PermissionName = (typeof Permissions)[keyof typeof Permissions];

/**
 * Jedyne "uprawnienie" w tokenie konta z hasłem tymczasowym (`AuthorityMapper.PASSWORD_CHANGE_REQUIRED`).
 * Z takim tokenem backend przepuszcza wyłącznie `POST /auth/change-password`.
 */
const PASSWORD_CHANGE_REQUIRED = 'PASSWORD_CHANGE_REQUIRED';

export function requiresPasswordChange(claims: AccessTokenClaims): boolean {
  return claims.permissions.includes(PASSWORD_CHANGE_REQUIRED);
}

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
