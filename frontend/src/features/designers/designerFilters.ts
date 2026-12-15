import type { DesignerFieldFilters, DesignerListFilters } from './types';

/**
 * Filtry listy projektantów <-> parametry adresu URL. Nazwy parametrów w URL są takie same jak w API,
 * więc link do przefiltrowanej listy da się skopiować, odświeżyć i cofnąć przyciskiem "wstecz".
 */

/** Limity zgodne z walidacją `DesignerController` (`@Size`). */
export const FILTER_LIMITS = {
  q: 100,
  firstName: 50,
  lastName: 50,
  email: 100,
  phoneNumber: 20,
} as const;

/** Cyfry i separatory, które backend usuwa przy normalizacji numeru (`PhoneNumbers.normalize`). */
const PHONE_FRAGMENT = /^\s*\+?[0-9 ()-]*$/;

export function isPhoneFragment(value: string): boolean {
  return PHONE_FRAGMENT.test(value);
}

export function hasDigit(value: string): boolean {
  return /\d/.test(value);
}

function readText(params: URLSearchParams, key: keyof DesignerListFilters): string | undefined {
  const value = params.get(key)?.trim();
  return value ? value.slice(0, FILTER_LIMITS[key]).trim() : undefined;
}

/** Wyszukiwanie ma pierwszeństwo: przy `q` w adresie filtry pól są pomijane (backend ich nie łączy). */
export function parseDesignerFilters(params: URLSearchParams): DesignerListFilters {
  const q = readText(params, 'q');
  if (q) {
    return { q };
  }
  return compactFilters({
    firstName: readText(params, 'firstName'),
    lastName: readText(params, 'lastName'),
    email: readText(params, 'email'),
    phoneNumber: readText(params, 'phoneNumber'),
  });
}

/** Usuwa puste wartości - stabilny klucz cache i czysty adres URL. */
function compactFilters(filters: DesignerListFilters): DesignerListFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value.trim() !== ''),
  );
}

export function toSearchParams(filters: DesignerListFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compactFilters(filters))) {
    params.set(key, value.trim());
  }
  return params;
}

export function countFilters(filters: DesignerListFilters): number {
  return Object.keys(compactFilters(filters)).length;
}

/** Walidacja panelu przed wysłaniem - backend odrzuca numer bez cyfr odpowiedzią 400. */
export function validateFieldFilters(
  filters: DesignerFieldFilters,
): Partial<Record<keyof DesignerFieldFilters, string>> {
  const phone = filters.phoneNumber?.trim();
  if (phone && !(isPhoneFragment(phone) && hasDigit(phone))) {
    return { phoneNumber: 'Podaj fragment numeru złożony z cyfr.' };
  }
  return {};
}
