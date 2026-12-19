import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import {
  INVALID_EMAIL_MESSAGE,
  REQUIRED_MESSAGE,
  validateEmail,
  validatePhoneNumber,
  validateText,
  VALIDATION_SUMMARY,
} from '@/utils/validation';
import { isEmployeePosition } from './employeeFilters';
import type {
  Employee,
  EmployeeCreateRequest,
  EmployeePosition,
  EmployeeUpdateRequest,
} from './types';

/**
 * Model formularza pracownika, walidacja i budowa żądań API. Reguły i limity jak w backendzie
 * (`EmployeeCreateRequestDTO`, `EmployeeUpdateRequestDTO`).
 */

export const EMPLOYEE_LIMITS = {
  firstName: 50,
  lastName: 50,
  email: 100,
  phoneNumber: 20,
} as const;

/** Największa data, którą da się wpisać w polu z czterocyfrowym rokiem. */
export const MAX_DATE = '9999-12-31';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface EmployeeFormValues {
  firstName: string;
  lastName: string;
  /** Tylko przy dodawaniu - backend nie zwraca ani nie zmienia e-maila istniejącego konta. */
  email: string;
  phoneNumber: string;
  hireDate: string;
  position: EmployeePosition | '';
}

export type EmployeeFieldName = keyof EmployeeFormValues;
export type EmployeeFormErrors = Partial<Record<EmployeeFieldName, string>>;

export interface EmployeeFormSubmitResult {
  fieldErrors?: EmployeeFormErrors;
  formError: string;
}

export const EMPTY_EMPLOYEE_FORM: EmployeeFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  hireDate: '',
  position: '',
};

export function toFormValues(employee: Employee): EmployeeFormValues {
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: '',
    phoneNumber: employee.phoneNumber,
    hireDate: employee.hireDate,
    position: employee.position,
  };
}

function validateDate(value: string): string | undefined {
  if (value === '') {
    return REQUIRED_MESSAGE;
  }
  return ISO_DATE.test(value) ? undefined : 'Podaj poprawną datę.';
}

/** Zwraca wyłącznie pola z błędami. `withEmail` - formularz dodawania. */
export function validateEmployeeForm(
  values: EmployeeFormValues,
  withEmail: boolean,
): EmployeeFormErrors {
  const errors: EmployeeFormErrors = {
    firstName: validateText(values.firstName, EMPLOYEE_LIMITS.firstName, true),
    lastName: validateText(values.lastName, EMPLOYEE_LIMITS.lastName, true),
    email: withEmail ? validateEmail(values.email, EMPLOYEE_LIMITS.email) : undefined,
    phoneNumber: validatePhoneNumber(values.phoneNumber, EMPLOYEE_LIMITS.phoneNumber),
    hireDate: validateDate(values.hireDate),
    position: values.position === '' ? REQUIRED_MESSAGE : undefined,
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** Body `PUT`. Wywoływane po walidacji, więc stanowisko jest już wybrane. */
export function toUpdateRequest(values: EmployeeFormValues): EmployeeUpdateRequest {
  if (!isEmployeePosition(values.position)) {
    throw new Error('Employee position is required');
  }
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    hireDate: values.hireDate,
    position: values.position,
  };
}

/** Body `POST`. */
export function toCreateRequest(values: EmployeeFormValues): EmployeeCreateRequest {
  return { ...toUpdateRequest(values), email: values.email.trim() };
}

const FIELD_NAMES = Object.keys(EMPTY_EMPLOYEE_FORM) as EmployeeFieldName[];

/** Odpowiedź 400 wskazuje pola, ale komunikaty ma po angielsku - pokazujemy własne. */
function mapServerFieldErrors(fieldErrors: Readonly<Record<string, string>>): EmployeeFormErrors {
  return Object.fromEntries(
    FIELD_NAMES.filter((field) => field in fieldErrors).map((field) => [
      field,
      field === 'email' ? INVALID_EMAIL_MESSAGE : 'Nieprawidłowa wartość.',
    ]),
  );
}

/** Reguły biznesowe (409) z `UserService` i `EmployeeService`, rozpoznawane po `detail`. */
const CONFLICTS: Readonly<Record<string, EmployeeFormSubmitResult>> = {
  'A user with this email already exists': {
    fieldErrors: { email: 'Ten adres e-mail jest już używany przez inne konto.' },
    formError: VALIDATION_SUMMARY,
  },
  'Cannot generate a unique username for this employee': {
    formError:
      'Nie udało się utworzyć unikalnego loginu z podanego imienia i nazwiska. Zmień ich zapis i spróbuj ponownie.',
  },
  'Cannot demote the last owner': {
    fieldErrors: {
      position: 'To jedyny administrator - najpierw nadaj to stanowisko innej osobie.',
    },
    formError: 'Nie można zmienić stanowiska jedynego administratora.',
  },
};

/** Wynik nieudanego zapisu do pokazania w formularzu: błędy pól albo komunikat ogólny. */
export function toSubmitResult(error: unknown): EmployeeFormSubmitResult {
  if (isApiError(error)) {
    const fieldErrors = mapServerFieldErrors(error.fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      return { fieldErrors, formError: VALIDATION_SUMMARY };
    }
    const conflict = error.isConflict && CONFLICTS[error.problem.detail ?? ''];
    if (conflict) {
      return conflict;
    }
    if (error.isNotFound) {
      return { formError: 'Ten pracownik już nie istnieje - mógł zostać usunięty.' };
    }
  }
  return { formError: getErrorMessage(error) };
}
