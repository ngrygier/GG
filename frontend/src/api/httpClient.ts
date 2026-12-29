import { getAccessToken } from '@/auth/tokenStorage';
import { ApiError } from './ApiError';
import { readProblemDetail } from './problemDetail';

/**
 * Klient HTTP dla backendu Spring Boot (cienka warstwa nad fetch).
 *
 * Zasady zgodne z SecurityConfig / CorsConfig backendu:
 *  - `/api/**`  - nagłówek `Authorization: Bearer <token>`, bez cookies (CORS bez credentials),
 *  - `/auth/**` - BEZ nagłówka Authorization (endpointy publiczne; wygasły token dawałby 401),
 *                 z `credentials: 'include'` (przyszłe cookie z refresh tokenem),
 *  - odpowiedź inna niż 2xx -> {@link ApiError} z {@link ProblemDetail},
 *  - 401 z `/api/**` -> wywołanie handlera ustawionego przez {@link setUnauthorizedHandler} (np. wylogowanie).
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Readonly<Record<string, QueryValue | readonly QueryValue[]>>;

export interface RequestOptions {
  method?: HttpMethod;
  /** Parametry zapytania. Wartości `null`, `undefined` i puste/białe stringi są pomijane. */
  query?: QueryParams;
  /** Body serializowane do JSON; `FormData` jest wysyłane bez zmian (`multipart/form-data`). */
  body?: unknown;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

const API_PREFIX = '/api/';
const AUTH_PREFIX = '/auth/';
const ACCEPT_HEADER = 'application/json, application/problem+json';

/** Bazowy adres z VITE_API_BASE_URL; domyślnie ten sam origin (proxy Vite). */
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

let unauthorizedHandler: (() => void) | null = null;

/** Rejestruje reakcję na 401 z `/api/**` (moduł logowania). `null` usuwa handler. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function isSkippedQueryValue(value: QueryValue): value is null | undefined {
  return (
    value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
  );
}

/** Buduje adres żądania. `path` musi zaczynać się od `/`, np. `/api/clients`. */
export function buildUrl(path: string, query?: QueryParams): string {
  if (!path.startsWith('/')) {
    throw new Error(`API path must start with '/': ${path}`);
  }

  const params = new URLSearchParams();
  if (query) {
    for (const [key, raw] of Object.entries(query)) {
      const values: readonly QueryValue[] = Array.isArray(raw) ? raw : [raw as QueryValue];
      for (const value of values) {
        if (!isSkippedQueryValue(value)) {
          params.append(key, String(value));
        }
      }
    }
  }

  const search = params.toString();
  return `${API_BASE_URL}${path}${search ? `?${search}` : ''}`;
}

function isFormData(body: unknown): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const text = await response.text();
  if (text.length === 0) {
    return undefined;
  }
  const contentType = response.headers.get('Content-Type') ?? '';
  return contentType.includes('json') ? JSON.parse(text) : text;
}

/** Wspólna część żądań: nagłówki, token, obsługa błędów. Zwraca odpowiedź 2xx. */
async function send(path: string, options: RequestOptions, accept: string): Promise<Response> {
  const { method = 'GET', query, body, signal, headers } = options;
  const isApiPath = path.startsWith(API_PREFIX);
  const isAuthPath = path.startsWith(AUTH_PREFIX);

  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', accept);
  const formData = isFormData(body);
  // Dla FormData nagłówek Content-Type (z granicą części) ustawia przeglądarka.
  if (body !== undefined && !formData) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (isApiPath) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : formData ? body : JSON.stringify(body),
      signal,
      credentials: isAuthPath ? 'include' : 'same-origin',
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error; // anulowanie - przekazujemy dalej oryginalny AbortError
    }
    throw ApiError.network(error);
  }

  if (!response.ok) {
    const problem = await readProblemDetail(response);
    if (response.status === 401 && isApiPath) {
      unauthorizedHandler?.();
    }
    throw new ApiError(problem);
  }

  return response;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, ACCEPT_HEADER);
  return (await readBody(response)) as T;
}

/** Plik z backendu (np. załącznik) jako `Blob` - z tokenem, więc nie wystarczy zwykły link. */
export async function requestBlob(path: string, options: BodylessOptions = {}): Promise<Blob> {
  const response = await send(path, { ...options, method: 'GET' }, `*/*, ${ACCEPT_HEADER}`);
  return response.blob();
}

type BodylessOptions = Omit<RequestOptions, 'method' | 'body'>;

/** Skróty dla metod HTTP. Typ odpowiedzi `T` odpowiada DTO backendu. */
export const http = {
  get: <T>(path: string, options?: BodylessOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: BodylessOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: BodylessOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: BodylessOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T = void>(path: string, options?: BodylessOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
