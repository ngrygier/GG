import type { PersonRef, TaskStatus } from './types';

export const TASK_STATUS_LABELS: Readonly<Record<TaskStatus, string>> = {
  TO_DO: 'Do zrobienia',
  IN_PROGRESS: 'W trakcie',
  DONE: 'Zakończone',
};

export function getPersonName(person: Pick<PersonRef, 'firstName' | 'lastName'>): string {
  return `${person.firstName} ${person.lastName}`.trim();
}

/** Imiona i nazwiska osób w kolejności z API, rozdzielone przecinkami. */
export function getPeopleNames(
  people: readonly Pick<PersonRef, 'firstName' | 'lastName'>[],
): string {
  return people.map(getPersonName).join(', ');
}

/** Największa wartość `Integer` w Javie - typ identyfikatorów w backendzie. */
const MAX_ID = 2_147_483_647;

/** Id z adresu URL; `null` dla wartości, które nie mogą być id (bez zapytania do API). */
export function parseId(raw: string | null | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return id > 0 && id <= MAX_ID ? id : null;
}
