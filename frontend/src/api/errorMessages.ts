import { isApiError } from './ApiError';

const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  0: 'Brak połączenia z serwerem. Sprawdź połączenie i spróbuj ponownie.',
  400: 'Przesłane dane są nieprawidłowe.',
  401: 'Sesja wygasła lub nie jesteś zalogowany.',
  403: 'Nie masz uprawnień do wykonania tej operacji.',
  404: 'Nie znaleziono zasobu.',
  409: 'Operacji nie można wykonać, ponieważ koliduje z istniejącymi danymi.',
  // Bramka / proxy (np. proxy Vite, gdy backend nie działa) - serwer aplikacji jest nieosiągalny.
  502: 'Serwer jest chwilowo niedostępny. Spróbuj ponownie później.',
  503: 'Serwer jest chwilowo niedostępny. Spróbuj ponownie później.',
  504: 'Serwer nie odpowiedział na czas. Spróbuj ponownie później.',
};

const SERVER_ERROR_MESSAGE = 'Wystąpił błąd serwera. Spróbuj ponownie później.';
const UNKNOWN_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd.';

/**
 * Komunikat dla użytkownika (po polsku) na podstawie statusu błędu.
 * Szczegóły z backendu (`problem.detail`, po angielsku) można pokazać dodatkowo przez {@link getErrorDetail}.
 */
export function getErrorMessage(error: unknown): string {
  if (!isApiError(error)) {
    return UNKNOWN_ERROR_MESSAGE;
  }
  const statusMessage = STATUS_MESSAGES[error.status];
  if (statusMessage) {
    return statusMessage;
  }
  return error.isServerError ? SERVER_ERROR_MESSAGE : UNKNOWN_ERROR_MESSAGE;
}

/** Opis błędu z backendu (np. powód 409), jeśli został zwrócony. */
export function getErrorDetail(error: unknown): string | undefined {
  return isApiError(error) ? error.problem.detail : undefined;
}

/** Błędy walidacji pól do przypisania w formularzu; pusty obiekt dla innych błędów. */
export function getFieldErrors(error: unknown): Readonly<Record<string, string>> {
  return isApiError(error) ? error.fieldErrors : {};
}
