import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { isCompany } from './format';
import type { Designer, DesignerKind, DesignerRequest } from './types';

/**
 * Model formularza projektanta, walidacja i budowa żądań API.
 * Reguły i limity są takie jak w backendzie (`DesignerCreateRequestDTO`, `DesignerUpdateRequestDTO`, `@PhoneNumber`),
 * żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */

/** Limity długości z adnotacji `@Size` w DTO backendu. */
export const DESIGNER_LIMITS = {
  firstName: 50,
  lastName: 50,
  companyName: 150,
  phoneNumber: 20,
  email: 100,
  note: 2000,
} as const;

/** Pola tekstowe żądania API. */
export type DesignerFormField = keyof DesignerRequest;
export type DesignerFormValues = Record<DesignerFormField, string> & { kind: DesignerKind };

/** Błędy pól. Klucze jak w odpowiedzi 400 backendu, np. `email`. */
export type DesignerFormErrors = Partial<Record<DesignerFormField, string>>;

export interface DesignerFormSubmitResult {
  fieldErrors?: DesignerFormErrors;
  formError: string;
}

export const EMPTY_DESIGNER_FORM: DesignerFormValues = {
  kind: 'INDIVIDUAL',
  firstName: '',
  lastName: '',
  companyName: '',
  phoneNumber: '',
  email: '',
  note: '',
};

/**
 * Pola formularza dla danego rodzaju i informacja, czy są wymagane (`NameRule` w backendzie: nazwa firmy albo imię
 * i nazwisko). W firmie imię i nazwisko to opcjonalna osoba kontaktowa; osoba fizyczna nie ma nazwy firmy.
 */
const REQUIRED_FIELDS: Readonly<
  Record<DesignerKind, Readonly<Partial<Record<DesignerFormField, boolean>>>>
> = {
  INDIVIDUAL: { firstName: true, lastName: true, phoneNumber: true, email: true, note: false },
  COMPANY: {
    companyName: true,
    firstName: false,
    lastName: false,
    phoneNumber: true,
    email: true,
    note: false,
  },
};

export function isFieldRequired(kind: DesignerKind, field: DesignerFormField): boolean {
  return REQUIRED_FIELDS[kind][field] ?? false;
}

const INVALID_EMAIL = 'Podaj poprawny adres e-mail.';

/** Te same znaki co `PhoneNumberValidator.ALLOWED` i ten sam zakres cyfr (6-15, jak E.164). */
const PHONE_ALLOWED = /^\+?[0-9 ()-]+$/;
const PHONE_MIN_DIGITS = 6;
const PHONE_MAX_DIGITS = 15;
/** Minimalna kontrola formatu - pełną walidację (`@Email`) wykonuje backend. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

function validatePhone(phone: string): string | undefined {
  if (!PHONE_ALLOWED.test(phone)) {
    return 'Dozwolone są cyfry, spacje, myślniki, nawiasy i znak + na początku.';
  }
  const digits = phone.replace(/\D/g, '').length;
  if (digits < PHONE_MIN_DIGITS || digits > PHONE_MAX_DIGITS) {
    return `Numer musi mieć od ${PHONE_MIN_DIGITS} do ${PHONE_MAX_DIGITS} cyfr.`;
  }
  return undefined;
}

function validateField(
  field: DesignerFormField,
  value: string,
  required: boolean,
): string | undefined {
  if (value === '') {
    return required ? 'To pole jest wymagane.' : undefined;
  }
  if (value.length > DESIGNER_LIMITS[field]) {
    return `Maksymalnie ${DESIGNER_LIMITS[field]} znaków.`;
  }
  if (field === 'phoneNumber') {
    return validatePhone(value);
  }
  if (field === 'email' && !EMAIL_PATTERN.test(value)) {
    return INVALID_EMAIL;
  }
  return undefined;
}

export function validateDesignerForm(values: DesignerFormValues): DesignerFormErrors {
  const errors: DesignerFormErrors = {};
  const fields = Object.keys(REQUIRED_FIELDS[values.kind]) as DesignerFormField[];
  for (const field of fields) {
    const error = validateField(field, values[field].trim(), isFieldRequired(values.kind, field));
    if (error) {
      errors[field] = error;
    }
  }
  return errors;
}

const optional = (value: string): string | null => value.trim() || null;

/**
 * Body `POST /api/designers` i `PUT /api/designers/{id}` - zawsze komplet pól, bo PUT czyści pominięte.
 * Zmiana firmy na osobę fizyczną usuwa nazwę firmy.
 */
export function toDesignerRequest(values: DesignerFormValues): DesignerRequest {
  return {
    firstName: optional(values.firstName),
    lastName: optional(values.lastName),
    companyName: values.kind === 'COMPANY' ? optional(values.companyName) : null,
    phoneNumber: values.phoneNumber.trim(),
    email: values.email.trim(),
    note: optional(values.note),
  };
}

/** Dane projektanta z API -> wartości formularza edycji. */
export function toFormValues(designer: Designer): DesignerFormValues {
  return {
    kind: isCompany(designer) ? 'COMPANY' : 'INDIVIDUAL',
    firstName: designer.firstName ?? '',
    lastName: designer.lastName ?? '',
    companyName: designer.companyName ?? '',
    phoneNumber: designer.phoneNumber,
    email: designer.email,
    note: designer.note ?? '',
  };
}

/** Komunikat ogólny, gdy formularz ma błędy pól (z walidacji w przeglądarce albo z odpowiedzi 400). */
export const VALIDATION_SUMMARY = 'Popraw zaznaczone pola i spróbuj ponownie.';

/** Wynik nieudanego zapisu do pokazania w formularzu: błędy pól (400) albo komunikat ogólny. */
export function toSubmitResult(error: unknown, kind: DesignerKind): DesignerFormSubmitResult {
  if (isApiError(error) && Object.keys(error.fieldErrors).length > 0) {
    // Regułę "nazwa firmy albo imię i nazwisko" backend zgłasza jako osobne pole - pokazujemy ją przy polach nazwy.
    const { nameProvided, ...serverErrors } = error.fieldErrors;
    const fieldErrors: DesignerFormErrors = { ...serverErrors };
    if (nameProvided && kind === 'COMPANY') {
      fieldErrors.companyName = 'Podaj nazwę studia projektowego.';
    } else if (nameProvided) {
      fieldErrors.firstName ??= 'Podaj imię i nazwisko.';
      fieldErrors.lastName ??= 'Podaj imię i nazwisko.';
    }
    // Format adresu sprawdza dokładniej backend - jego komunikat jest po angielsku.
    if (fieldErrors.email) {
      fieldErrors.email = INVALID_EMAIL;
    }
    return { fieldErrors, formError: VALIDATION_SUMMARY };
  }
  if (isApiError(error) && error.isNotFound) {
    return { formError: 'Ten projektant już nie istnieje - został usunięty.' };
  }
  // Dla błędów 4xx backend podaje przyczynę w `detail` (po angielsku) - dokładamy ją do polskiego komunikatu.
  const detail = getErrorDetail(error);
  const message = getErrorMessage(error);
  const withDetail = detail && isApiError(error) && error.isClientError;
  return { formError: withDetail ? `${message} ${detail}` : message };
}
