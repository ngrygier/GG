import {
  EMPLOYEE_POSITIONS,
  type Employee,
  type EmployeeListFilters,
  type EmployeePosition,
} from './types';

/** Filtry listy pracowników <-> parametry adresu URL (link do przefiltrowanej listy da się skopiować). */

export const SEARCH_MAX_LENGTH = 100;

export function isEmployeePosition(value: string | null): value is EmployeePosition {
  return EMPLOYEE_POSITIONS.some((position) => position === value);
}

export function parseEmployeeFilters(params: URLSearchParams): EmployeeListFilters {
  const q = params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH);
  const position = params.get('position');
  return {
    q: q || undefined,
    position: isEmployeePosition(position) ? position : undefined,
  };
}

export function toSearchParams({ q, position }: EmployeeListFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (q) {
    params.set('q', q);
  }
  if (position) {
    params.set('position', position);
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
