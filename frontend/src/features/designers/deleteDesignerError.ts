import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface DeleteDesignerErrorInfo {
  message: string;
  /** Usunięcia nie da się wykonać (409, 404) - ponowienie nic nie da, przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
  /** Projektant już nie istnieje (404) - po zamknięciu okna wracamy do listy. */
  gone: boolean;
}

/** Komunikat dla nieudanego `DELETE /api/designers/{id}`. Jedyne powiązanie blokujące usunięcie to prowizje. */
export function describeDeleteDesignerError(error: unknown): DeleteDesignerErrorInfo {
  if (isApiError(error) && error.isConflict) {
    return {
      message: 'Nie można usunąć projektanta, ponieważ ma powiązane prowizje.',
      blocked: true,
      gone: false,
    };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ten projektant został już usunięty.', blocked: true, gone: true };
  }
  return { message: getErrorMessage(error), blocked: false, gone: false };
}
