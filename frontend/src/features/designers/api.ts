import { http } from '@/api/httpClient';
import { FILTER_LIMITS, hasDigit, isPhoneFragment } from './designerFilters';
import type { Designer, DesignerFieldFilters, DesignerListFilters, DesignerRequest } from './types';

const DESIGNERS_PATH = '/api/designers';

/**
 * Lista projektantów - z wyszukiwania (`q`) albo z filtrów pól; bez parametrów wszyscy. Backend nie ma paginacji,
 * a wyniki wyszukiwania i filtrów zwraca bez ustalonej kolejności, więc sortujemy je tak jak pełną listę:
 * po nazwisku, imieniu i id. Wymaga uprawnienia `DESIGNER_READ`.
 */
export async function fetchDesigners(
  { q, ...fieldFilters }: DesignerListFilters,
  signal?: AbortSignal,
): Promise<Designer[]> {
  const designers = q
    ? await searchDesigners(q, signal)
    : await filterDesigners(fieldFilters, signal);
  return [...designers].sort(compareByName);
}

function compareByName(a: Designer, b: Designer): number {
  return (
    a.lastName.localeCompare(b.lastName, 'pl') ||
    a.firstName.localeCompare(b.firstName, 'pl') ||
    a.id - b.id
  );
}

/** `GET /api/designers` - filtry po polach (AND); puste parametry pomija klient HTTP. */
function filterDesigners(filters: DesignerFieldFilters, signal?: AbortSignal): Promise<Designer[]> {
  return http.get<Designer[]>(DESIGNERS_PATH, { query: { ...filters }, signal });
}

/**
 * `GET /api/designers/search?q=` porównuje całą frazę z każdym polem osobno, dlatego:
 *  - fragment telefonu wysyłamy bez separatorów - numery są tak zapisane (`500 123` -> `500123`),
 *  - fraza z kilku słów może być imieniem i nazwiskiem ("Olaf Sikorski") - te wyniki daje
 *    `GET /api/designers/search/full-name`, więc łączymy odpowiedzi obu endpointów.
 */
async function searchDesigners(phrase: string, signal?: AbortSignal): Promise<Designer[]> {
  const q = isPhoneFragment(phrase) && hasDigit(phrase) ? phrase.replace(/[ ()-]/g, '') : phrase;
  const byPhrase = http.get<Designer[]>(`${DESIGNERS_PATH}/search`, { query: { q }, signal });

  const fullName = splitFullName(q);
  if (!fullName) {
    return byPhrase;
  }

  const byFullName = http.get<Designer[]>(`${DESIGNERS_PATH}/search/full-name`, {
    query: { ...fullName },
    signal,
  });
  const results = (await Promise.all([byPhrase, byFullName])).flat();
  return [...new Map(results.map((designer) => [designer.id, designer])).values()];
}

/** "Anna Maria Nowak" -> imię "Anna Maria", nazwisko "Nowak"; `null` dla jednego słowa i zbyt długich części. */
function splitFullName(phrase: string): { firstName: string; lastName: string } | null {
  const match = /^(.+)\s+(\S+)$/.exec(phrase.trim());
  const firstName = match?.[1]?.trim();
  const lastName = match?.[2];
  if (
    !firstName ||
    !lastName ||
    firstName.length > FILTER_LIMITS.firstName ||
    lastName.length > FILTER_LIMITS.lastName
  ) {
    return null;
  }
  return { firstName, lastName };
}

/** `GET /api/designers/{id}` - szczegóły projektanta; 404, gdy nie istnieje. Wymaga `DESIGNER_READ`. */
export function fetchDesigner(id: number, signal?: AbortSignal): Promise<Designer> {
  return http.get<Designer>(`${DESIGNERS_PATH}/${id}`, { signal });
}

/**
 * `POST /api/designers` - 201 z utworzonym projektantem; 400 z błędami pól w `ApiError.fieldErrors`.
 * Wymaga `DESIGNER_CREATE`.
 */
export function createDesigner(request: DesignerRequest): Promise<Designer> {
  return http.post<Designer>(DESIGNERS_PATH, request);
}

/** `PUT /api/designers/{id}` - pełne dane projektanta. 200 z projektantem; 404, 400. Wymaga `DESIGNER_UPDATE`. */
export function updateDesigner(id: number, request: DesignerRequest): Promise<Designer> {
  return http.put<Designer>(`${DESIGNERS_PATH}/${id}`, request);
}

/**
 * `DELETE /api/designers/{id}` - 204; 409, gdy projektant ma prowizje; 404, gdy już nie istnieje.
 * Wymaga `DESIGNER_DELETE`.
 */
export function deleteDesigner(id: number): Promise<void> {
  return http.delete<void>(`${DESIGNERS_PATH}/${id}`);
}
