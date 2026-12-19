import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import { isCompany } from './format';
import type {
  Designer,
  DesignerKind,
  DesignerListQuery,
  DesignerRequest,
  DesignerSort,
} from './types';

const DESIGNERS_PATH = '/api/designers';

/** Stała liczba projektantów na stronie listy (jak w module Klienci). */
export const DESIGNERS_PAGE_SIZE = 10;

/** Limit `firstName` i `lastName` w `GET /api/designers` (`@Size`). */
const NAME_FILTER_MAX_LENGTH = 50;

/** Fragment numeru telefonu: co najmniej jedna cyfra i separatory, które backend usuwa przy zapisie numeru. */
const PHONE_FRAGMENT = /^\+?[ ()-]*\d[0-9 ()-]*$/;

/**
 * Wszyscy pasujący do wyszukiwania (`q`) projektanci w kolejności z `sort` (domyślnie najnowsi pierwsi).
 * Wyszukuje i sortuje backend. Wymaga uprawnienia `DESIGNER_READ`.
 */
export function fetchDesigners(
  { q, sort }: DesignerListQuery,
  signal?: AbortSignal,
): Promise<Designer[]> {
  return q ? searchDesigners(q, sort, signal) : listDesigners({ sort }, signal);
}

/**
 * Projektanci wybranego rodzaju, w tej samej kolejności. `DesignerController` nie ma takiego parametru, ale zwraca
 * całą listę, więc wynik jest kompletny.
 * TODO: gdy lista w backendzie będzie stronicowana, filtr rodzaju musi trafić do API razem z `page` i `size`.
 */
export function filterByKind(
  designers: readonly Designer[],
  kind: DesignerKind | undefined,
): readonly Designer[] {
  return kind
    ? designers.filter((designer) => isCompany(designer) === (kind === 'COMPANY'))
    : designers;
}

/**
 * Wycina stronę listy w formacie `PageResponse`. `GET /api/designers` nie ma parametrów `page` i `size` (zwraca
 * całą listę), więc podział na strony jest po stronie przeglądarki.
 * TODO: gdy backend zacznie zwracać `PageResponse` (jak `GET /api/clients`), usunąć i wysyłać `page` i `size` do API.
 */
export function toDesignersPage(
  designers: readonly Designer[],
  page: number,
): PageResponse<Designer> {
  const size = DESIGNERS_PAGE_SIZE;
  const totalPages = Math.ceil(designers.length / size);
  return {
    content: designers.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: designers.length,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
    hasNext: page < totalPages - 1,
    hasPrevious: page > 0,
  };
}

/** `GET /api/designers` - cała lista albo pasujący do imienia i nazwiska (AND); puste parametry pomija klient HTTP. */
function listDesigners(
  params: { firstName?: string; lastName?: string; sort?: DesignerSort },
  signal?: AbortSignal,
): Promise<Designer[]> {
  return http.get<Designer[]>(DESIGNERS_PATH, { query: { ...params }, signal });
}

/**
 * `GET /api/designers/search?q=` porównuje całą frazę z każdym polem osobno, dlatego:
 *  - fragment telefonu wysyłamy bez separatorów - numery są tak zapisane (`500 123` -> `500123`),
 *  - fraza z kilku słów może być imieniem i nazwiskiem ("Olaf Sikorski") - te wyniki dają filtry `firstName`
 *    i `lastName`, więc łączymy odpowiedzi obu zapytań.
 */
async function searchDesigners(
  phrase: string,
  sort: DesignerSort | undefined,
  signal?: AbortSignal,
): Promise<Designer[]> {
  const q = PHONE_FRAGMENT.test(phrase) ? phrase.replace(/[ ()-]/g, '') : phrase;
  const byPhrase = http.get<Designer[]>(`${DESIGNERS_PATH}/search`, { query: { q, sort }, signal });

  const fullName = splitFullName(q);
  if (!fullName) {
    return byPhrase;
  }

  const [phraseResults, nameResults] = await Promise.all([
    byPhrase,
    listDesigners({ ...fullName, sort }, signal),
  ]);
  if (nameResults.length === 0) {
    return phraseResults;
  }
  if (phraseResults.length === 0) {
    return nameResults;
  }
  // Oba zapytania coś znalazły - wspólną kolejność bierzemy z pełnej listy, żeby nie powielać reguł sortowania.
  const matchingIds = new Set([...phraseResults, ...nameResults].map(({ id }) => id));
  const all = await listDesigners({ sort }, signal);
  return all.filter(({ id }) => matchingIds.has(id));
}

/** "Anna Maria Nowak" -> imię "Anna Maria", nazwisko "Nowak"; `null` dla jednego słowa i zbyt długich części. */
function splitFullName(phrase: string): { firstName: string; lastName: string } | null {
  const match = /^(.+)\s+(\S+)$/.exec(phrase.trim());
  const firstName = match?.[1]?.trim();
  const lastName = match?.[2];
  if (
    !firstName ||
    !lastName ||
    firstName.length > NAME_FILTER_MAX_LENGTH ||
    lastName.length > NAME_FILTER_MAX_LENGTH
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
