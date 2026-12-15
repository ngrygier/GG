import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface DeleteEmployeeErrorInfo {
  message: string;
  /** Ponowienie nic nie da (409, 404) - przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
  /** Pracownik już nie istnieje (404) - po zamknięciu okna wracamy do listy. */
  gone: boolean;
}

/** Komunikat dla nieudanego `DELETE /api/employees/{id}`. */
export function describeDeleteEmployeeError(error: unknown): DeleteEmployeeErrorInfo {
  if (isApiError(error) && error.isConflict) {
    const message =
      error.problem.detail === 'Owners cannot be deleted'
        ? 'Nie można usunąć osoby na stanowisku administratora.'
        : 'Nie można usunąć pracownika, ponieważ ma powiązane dane w systemie.';
    return { message, blocked: true, gone: false };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ten pracownik został już usunięty.', blocked: true, gone: true };
  }
  return { message: getErrorMessage(error), blocked: false, gone: false };
}
