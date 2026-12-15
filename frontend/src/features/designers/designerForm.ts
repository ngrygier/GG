import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import type { Designer, DesignerRequest } from './types';

/**
 * Model formularza projektanta, walidacja i budowa żądań API.
 * Reguły i limity są takie jak w backendzie (`DesignerCreateRequestDTO`, `DesignerUpdateRequestDTO`, `@PhoneNumber`),
 * żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */

/** Limity długości z adnotacji `@Size` w DTO backendu. */
export const DESIGNER_LIMITS = {
  firstName: 50,
  lastName: 50,
  phoneNumber: 20,
  email: 100,
} as const;

/** Formularz ma dokładnie pola żądania API - wszystkie tekstowe i wymagane. */
export type DesignerFormValues = DesignerRequest;
export type DesignerFormField = keyof DesignerFormValues;

/** Błędy pól. Klucze jak w odpowiedzi 400 backendu, np. `email`. */
export type DesignerFormErrors = Partial<Record<DesignerFormField, string>>;

export interface DesignerFormSubmitResult {
  fieldErrors?: DesignerFormErrors;
  formError: string;
}

export const EMPTY_DESIGNER_FORM: DesignerFormValues = {
  firstName: '',
  lastName: '',
  phoneNumber: '',
  email: '',
};

const FIELDS: readonly DesignerFormField[] = ['firstName', 'lastName', 'phoneNumber', 'email'];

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

function validateField(field: DesignerFormField, value: string): string | undefined {
  if (value === '') {
    return 'To pole jest wymagane.';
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
  for (const field of FIELDS) {
    const error = validateField(field, values[field].trim());
    if (error) {
      errors[field] = error;
    }
  }
  return errors;
}

/** Body `POST /api/designers` i `PUT /api/designers/{id}`. */
export function toDesignerRequest(values: DesignerFormValues): DesignerRequest {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    email: values.email.trim(),
  };
}

/** Dane projektanta z API -> wartości formularza edycji. */
export function toFormValues({
  firstName,
  lastName,
  phoneNumber,
  email,
}: Designer): DesignerFormValues {
  return { firstName, lastName, phoneNumber, email };
}

/** Komunikat ogólny, gdy formularz ma błędy pól (z walidacji w przeglądarce albo z odpowiedzi 400). */
export const VALIDATION_SUMMARY = 'Popraw zaznaczone pola i spróbuj ponownie.';

/** Wynik nieudanego zapisu do pokazania w formularzu: błędy pól (400) albo komunikat ogólny. */
export function toSubmitResult(error: unknown): DesignerFormSubmitResult {
  if (isApiError(error) && Object.keys(error.fieldErrors).length > 0) {
    const fieldErrors: DesignerFormErrors = { ...error.fieldErrors };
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
