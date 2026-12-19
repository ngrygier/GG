/**
 * Reguły pól wspólne dla formularzy - takie same jak w DTO backendu (`@NotBlank`, `@Size`, `@Email`,
 * `@PhoneNumber`). Zwracają komunikat błędu albo `undefined`.
 */

export const REQUIRED_MESSAGE = 'To pole jest wymagane.';
export const INVALID_EMAIL_MESSAGE = 'Podaj poprawny adres e-mail.';
/** Komunikat ogólny, gdy formularz ma błędy pól (z walidacji w przeglądarce albo z odpowiedzi 400). */
export const VALIDATION_SUMMARY = 'Popraw zaznaczone pola i spróbuj ponownie.';

/** Te same znaki co `PhoneNumberValidator.ALLOWED` i ten sam zakres cyfr (6-15, jak E.164). */
const PHONE_ALLOWED = /^\s*\+?[0-9 ()-]+$/;
const PHONE_MIN_DIGITS = 6;
const PHONE_MAX_DIGITS = 15;
/** Minimalna kontrola formatu - pełną walidację (`@Email`) wykonuje backend. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

export function validateText(value: string, max: number, required: boolean): string | undefined {
  const trimmed = value.trim();
  if (required && trimmed === '') {
    return REQUIRED_MESSAGE;
  }
  return trimmed.length > max ? `Maksymalnie ${max} znaków.` : undefined;
}

export function validateEmail(value: string, max: number): string | undefined {
  const error = validateText(value, max, true);
  if (error) {
    return error;
  }
  return EMAIL_PATTERN.test(value.trim()) ? undefined : INVALID_EMAIL_MESSAGE;
}

export function validatePhoneNumber(value: string, max: number): string | undefined {
  const error = validateText(value, max, true);
  if (error) {
    return error;
  }
  if (!PHONE_ALLOWED.test(value.trim())) {
    return 'Dozwolone są cyfry, spacje, myślniki, nawiasy i znak + na początku.';
  }
  const digits = value.replace(/\D/g, '').length;
  return digits < PHONE_MIN_DIGITS || digits > PHONE_MAX_DIGITS
    ? `Numer musi mieć od ${PHONE_MIN_DIGITS} do ${PHONE_MAX_DIGITS} cyfr.`
    : undefined;
}
