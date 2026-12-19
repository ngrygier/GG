import {
  EMPLOYEE_POSITIONS,
  EMPLOYEE_SORTS,
  type Employee,
  type EmployeeListFilters,
  type EmployeeListParams,
  type EmployeePosition,
  type EmployeeSort,
} from './types';

/** Filtry, sortowanie i strona listy pracowników <-> parametry adresu URL (link do listy da się skopiować). */

export const SEARCH_MAX_LENGTH = 100;

/** Kolejność listy, gdy w adresie nie ma `sort`. Wysyłana do API, bo backend domyślnie zwraca najnowszych. */
export const DEFAULT_SORT: EmployeeSort = 'lastName,asc';

export function isEmployeePosition(value: string | null): value is EmployeePosition {
  return EMPLOYEE_POSITIONS.some((position) => position === value);
}

export function isEmployeeSort(value: string | null): value is EmployeeSort {
  return EMPLOYEE_SORTS.some((sort) => sort === value);
}

export function parseEmployeeFilters(params: URLSearchParams): EmployeeListFilters {
  const q = params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH);
  const position = params.get('position');
  const sort = params.get('sort');
  return {
    q: q || undefined,
    position: isEmployeePosition(position) ? position : undefined,
    sort: isEmployeeSort(sort) ? sort : undefined,
  };
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

/** Adres listy. Pierwsza strona jest pomijana, jak puste filtry. */
export function toSearchParams({ q, position, sort, page }: EmployeeListParams): URLSearchParams {
  const params = new URLSearchParams();
  if (q) {
    params.set('q', q);
  }
  if (position) {
    params.set('position', position);
  }
  if (sort) {
    params.set('sort', sort);
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}

/** Małe litery bez znaków diakrytycznych: "Łukasz Żak" -> "lukasz zak" ("ł" nie rozkłada się w NFD). */
function normalize(value: string): string {
  return value
    .toLocaleLowerCase('pl-PL')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/** Każde słowo zapytania musi wystąpić w imieniu lub nazwisku - "Jan Kow" i "Kow Jan" dają ten sam wynik. */
export function searchEmployees(
  employees: readonly Employee[],
  query: string | undefined,
): readonly Employee[] {
  const words = normalize(query ?? '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) {
    return employees;
  }
  return employees.filter((employee) => {
    const name = normalize(`${employee.firstName} ${employee.lastName}`);
    return words.every((word) => name.includes(word));
  });
}
