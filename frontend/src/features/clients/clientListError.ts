import { getErrorDetail, getFieldErrors } from '@/api/errorMessages';

/**
 * Komunikaty 400 listy klientów z pola `detail` (`PageRequests`, `ClientService.validateCreatedRange`,
 * konwersja parametrów w Springu) -> opis po polsku.
 */
const DETAIL_MESSAGES: readonly (readonly [pattern: RegExp, message: string])[] = [
  [
    /^(Cannot sort by|Sort must have the form|Sort direction must be)/,
    'Nieprawidłowy sposób sortowania. Wybierz jedną z opcji listy „Sortuj”.',
  ],
  [
    /^Failed to convert 'type'/,
    'Nieprawidłowy typ klienta. Dostępne typy to firma i osoba prywatna.',
  ],
  [
    /^createdFrom must not be after createdTo/,
    'Nieprawidłowy zakres dat: data „Klient od” nie może być późniejsza niż „Klient do”.',
  ],
  [
    /^createdFrom and createdTo must be between/,
    'Data dodania klienta jest poza obsługiwanym zakresem (najwcześniej 01.01.1900).',
  ],
  [/^Failed to convert 'created(From|To)'/, 'Nieprawidłowa data dodania klienta.'],
  [/^(Page must not be|Size must be)/, 'Nieprawidłowy numer lub rozmiar strony.'],
  [/^Failed to convert /, 'Jeden z parametrów listy ma nieprawidłową wartość.'],
];

/** Przyczyna błędu listy dla użytkownika. Nieznany `detail` pokazujemy bez zmian. */
export function describeClientListError(error: unknown): string | undefined {
  // Błędy walidacji parametrów (np. "phone: must contain at least one digit").
  const fieldErrors = Object.entries(getFieldErrors(error));
  if (fieldErrors.length > 0) {
    return fieldErrors.map(([field, message]) => `${field}: ${message}`).join('; ');
  }
  const detail = getErrorDetail(error);
  if (!detail) {
    return undefined;
  }
  return DETAIL_MESSAGES.find(([pattern]) => pattern.test(detail))?.[1] ?? detail;
}
