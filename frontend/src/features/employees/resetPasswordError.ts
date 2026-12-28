import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface ResetPasswordErrorInfo {
  message: string;
  /** Ponowienie nic nie da (409, 404, 403) - przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
}

/** Reguły biznesowe (409) z `EmployeeService.resetPassword` i `UserService.resetPassword`, rozpoznawane po `detail`. */
const CONFLICTS: Readonly<Record<string, string>> = {
  'Use change password to change your own password':
    'Nie można zresetować własnego hasła. Zmienisz je w module Ustawienia.',
  'User is set as inactive': 'Konto tego pracownika jest nieaktywne - nie można zresetować hasła.',
};

/** Komunikat dla nieudanego `POST /api/employees/{id}/reset-password`. */
export function describeResetPasswordError(error: unknown): ResetPasswordErrorInfo {
  if (isApiError(error) && error.isConflict) {
    return {
      message: CONFLICTS[error.problem.detail ?? ''] ?? getErrorMessage(error),
      blocked: true,
    };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ten pracownik już nie istnieje - mógł zostać usunięty.', blocked: true };
  }
  if (isApiError(error) && error.isForbidden) {
    return { message: 'Nie masz uprawnień do resetowania haseł pracowników.', blocked: true };
  }
  return { message: getErrorMessage(error), blocked: false };
}
