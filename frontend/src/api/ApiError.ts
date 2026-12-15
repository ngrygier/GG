import { NETWORK_ERROR_STATUS, type ProblemDetail } from './problemDetail';

/**
 * Jedyny typ błędu rzucany przez klienta HTTP dla odpowiedzi innych niż 2xx oraz dla błędów sieci.
 * Przerwanie żądania (AbortSignal, np. anulowanie zapytania przez React Query) NIE jest zamieniane na ApiError.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetail;

  constructor(problem: ProblemDetail, options?: ErrorOptions) {
    super(problem.detail ?? problem.title ?? `HTTP ${problem.status}`, options);
    this.name = 'ApiError';
    this.status = problem.status;
    this.problem = problem;
  }

  static network(cause: unknown): ApiError {
    return new ApiError(
      {
        status: NETWORK_ERROR_STATUS,
        title: 'Network error',
        detail: 'The server could not be reached',
      },
      { cause },
    );
  }

  /** Błędy walidacji pól (`pole -> komunikat`); pusty obiekt, gdy backend ich nie zwrócił. */
  get fieldErrors(): Readonly<Record<string, string>> {
    return this.problem.errors ?? {};
  }

  get isNetworkError(): boolean {
    return this.status === NETWORK_ERROR_STATUS;
  }

  get isValidationError(): boolean {
    return this.status === 400 && this.problem.errors !== undefined;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
