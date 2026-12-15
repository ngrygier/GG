/**
 * Odpowiedź błędu backendu w formacie RFC 9457 (`application/problem+json`),
 * zgodna z `pl.gg.crm.exception.GlobalExceptionHandler`.
 *
 * Statusy zwracane przez backend:
 *  - 400 - walidacja (`title: "Validation failed"`, mapa `errors`) albo niepoprawne parametry (`InvalidRequestException`),
 *  - 401 - brak / niepoprawny / wygasły token (odpowiedź może nie mieć body - wtedy tworzymy ProblemDetail zastępczy),
 *  - 403 - brak uprawnienia (`@PreAuthorize`),
 *  - 404 - brak zasobu (`ResourceNotFoundException`),
 *  - 409 - reguła biznesowa lub spójność danych (`BusinessRuleViolationException`, `DataIntegrityViolationException`).
 */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  /**
   * Błędy walidacji `pole -> komunikat`. Klucze to nazwy pól DTO (np. `email`, `phoneNumber`),
   * reguły `@AssertTrue` występują pod nazwą właściwości (np. `nameProvided` - "firma albo imię i nazwisko"),
   * a reguły obejmujące kilka parametrów zapytania pod kluczem `parameters`.
   */
  errors?: Record<string, string>;
}

/** Status używany dla błędów sieci (brak odpowiedzi serwera). */
export const NETWORK_ERROR_STATUS = 0;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function parseFieldErrors(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/**
 * Zamienia dowolne body odpowiedzi błędu na {@link ProblemDetail}. Status z odpowiedzi HTTP ma pierwszeństwo,
 * a brakujące pola są uzupełniane, więc wynik zawsze nadaje się do wyświetlenia.
 */
export function toProblemDetail(body: unknown, status: number, statusText = ''): ProblemDetail {
  const source = isRecord(body) ? body : {};
  return {
    type: optionalString(source.type),
    title: optionalString(source.title) ?? optionalString(statusText),
    status,
    detail: optionalString(source.detail),
    instance: optionalString(source.instance),
    errors: parseFieldErrors(source.errors),
  };
}

/** Odczytuje ProblemDetail z odpowiedzi błędu. Nigdy nie rzuca - niepoprawne lub puste body daje wynik zastępczy. */
export async function readProblemDetail(response: Response): Promise<ProblemDetail> {
  let body: unknown = undefined;
  try {
    const text = await response.text();
    const contentType = response.headers.get('Content-Type') ?? '';
    if (text.length > 0 && contentType.includes('json')) {
      body = JSON.parse(text);
    }
  } catch {
    // Uszkodzone body - zostaje ProblemDetail zbudowany ze statusu HTTP.
  }
  return toProblemDetail(body, response.status, response.statusText);
}
