import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface DeleteOfferErrorInfo {
  message: string;
  /** Usunięcia nie da się wykonać - ponowienie nic nie da, przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
  /** Oferta już nie istnieje (404) - po zamknięciu okna wracamy do listy. */
  gone: boolean;
}

/** Komunikat dla nieudanego `DELETE /api/offers/{id}`. */
export function describeDeleteOfferError(error: unknown): DeleteOfferErrorInfo {
  if (isApiError(error) && error.isConflict) {
    return {
      message: 'Nie można usunąć oferty, ponieważ jest powiązana z projektem lub umową.',
      blocked: true,
      gone: false,
    };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ta oferta została już usunięta.', blocked: true, gone: true };
  }
  return { message: getErrorMessage(error), blocked: false, gone: false };
}
