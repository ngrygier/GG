import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface DeleteContractErrorInfo {
  message: string;
  /** Usunięcia nie da się wykonać - ponowienie nic nie da, przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
  /** Umowa już nie istnieje (404) - po zamknięciu okna wracamy do listy. */
  gone: boolean;
}

/** Komunikat dla nieudanego `DELETE /api/contracts/{id}`. */
export function describeDeleteContractError(error: unknown): DeleteContractErrorInfo {
  if (isApiError(error) && error.isConflict) {
    // `ContractService.deleteContract` - podpisana umowa jest dokumentem do przechowywania.
    return {
      message: 'Nie można usunąć umowy, ponieważ została podpisana.',
      blocked: true,
      gone: false,
    };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ta umowa została już usunięta.', blocked: true, gone: true };
  }
  return { message: getErrorMessage(error), blocked: false, gone: false };
}
