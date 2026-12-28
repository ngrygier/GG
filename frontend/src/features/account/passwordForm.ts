import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import type { ChangePasswordRequest } from '@/auth/types';
import { REQUIRED_MESSAGE, VALIDATION_SUMMARY } from '@/utils/validation';

/**
 * Model formularza zmiany hasła i jego walidacja. Reguły nowego hasła jak w `ChangePasswordRequest` backendu:
 * 12-72 znaki (72 to limit BCrypt), co najmniej jedna mała litera, wielka litera i cyfra.
 */

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 72;

const LOWERCASE = /\p{Ll}/u;
const UPPERCASE = /\p{Lu}/u;
const DIGIT = /\d/;

/** Opis wymagań pokazywany pod polem nowego hasła. */
export const PASSWORD_REQUIREMENTS = `Od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków, w tym co najmniej jedna mała litera, jedna wielka litera i jedna cyfra.`;

export interface ChangePasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type ChangePasswordFieldName = keyof ChangePasswordFormValues;
export type ChangePasswordFormErrors = Partial<Record<ChangePasswordFieldName, string>>;

export interface ChangePasswordSubmitResult {
  fieldErrors?: ChangePasswordFormErrors;
  formError: string;
}

export const EMPTY_CHANGE_PASSWORD_FORM: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function validateNewPassword(value: string, currentPassword: string): string | undefined {
  if (value.trim() === '') {
    return REQUIRED_MESSAGE;
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Hasło musi mieć co najmniej ${PASSWORD_MIN_LENGTH} znaków.`;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Hasło może mieć maksymalnie ${PASSWORD_MAX_LENGTH} znaki.`;
  }
  if (!LOWERCASE.test(value) || !UPPERCASE.test(value) || !DIGIT.test(value)) {
    return 'Hasło musi zawierać małą literę, wielką literę i cyfrę.';
  }
  if (value === currentPassword) {
    return 'Nowe hasło musi różnić się od obecnego.';
  }
  return undefined;
}

/** Zwraca wyłącznie pola z błędami. */
export function validateChangePasswordForm(
  values: ChangePasswordFormValues,
): ChangePasswordFormErrors {
  const errors: ChangePasswordFormErrors = {
    currentPassword: values.currentPassword === '' ? REQUIRED_MESSAGE : undefined,
    newPassword: validateNewPassword(values.newPassword, values.currentPassword),
    confirmPassword:
      values.confirmPassword === ''
        ? REQUIRED_MESSAGE
        : values.confirmPassword !== values.newPassword
          ? 'Hasła nie są zgodne.'
          : undefined,
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** Body `POST /auth/change-password`. Hasła są wysyłane bez zmian (bez przycinania spacji). */
export function toChangePasswordRequest(values: ChangePasswordFormValues): ChangePasswordRequest {
  return { currentPassword: values.currentPassword, newPassword: values.newPassword };
}

/** Reguły z `UserService.changePassword` (400 `InvalidRequestException`), rozpoznawane po `detail`. */
const INVALID_REQUESTS: Readonly<Record<string, ChangePasswordSubmitResult>> = {
  'Current password is incorrect': {
    fieldErrors: { currentPassword: 'Podane hasło jest nieprawidłowe.' },
    formError: VALIDATION_SUMMARY,
  },
  'New password must differ from the current one': {
    fieldErrors: { newPassword: 'Nowe hasło musi różnić się od obecnego.' },
    formError: VALIDATION_SUMMARY,
  },
};

/** Wynik nieudanej zmiany hasła do pokazania w formularzu. */
export function toChangePasswordSubmitResult(error: unknown): ChangePasswordSubmitResult {
  if (isApiError(error)) {
    const known = error.status === 400 && INVALID_REQUESTS[error.problem.detail ?? ''];
    if (known) {
      return known;
    }
    const serverFields = error.fieldErrors;
    const fieldErrors: ChangePasswordFormErrors = {};
    if ('newPassword' in serverFields) {
      fieldErrors.newPassword = `Hasło nie spełnia wymagań. ${PASSWORD_REQUIREMENTS}`;
    }
    if ('currentPassword' in serverFields) {
      fieldErrors.currentPassword = REQUIRED_MESSAGE;
    }
    if (Object.keys(fieldErrors).length > 0) {
      return { fieldErrors, formError: VALIDATION_SUMMARY };
    }
  }
  return { formError: getErrorMessage(error) };
}
