import type { Designer } from './types';

/** Projektant-firma (studio projektowe) ma uzupełnioną nazwę firmy - ta sama reguła co `displayName` w backendzie. */
export function isCompany(designer: Pick<Designer, 'companyName'>): boolean {
  return Boolean(designer.companyName?.trim());
}

/** Osoba kontaktowa studia (imię i nazwisko podane obok nazwy firmy); `null` dla osób fizycznych. */
export function getContactPerson(designer: Designer): string | null {
  if (!isCompany(designer)) {
    return null;
  }
  return [designer.firstName, designer.lastName].filter(Boolean).join(' ') || null;
}
