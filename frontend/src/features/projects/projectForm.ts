import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { validateText, VALIDATION_SUMMARY } from '@/utils/validation';
import {
  PROJECT_STATUSES,
  type Project,
  type ProjectStatus,
  type ProjectUpdateRequest,
} from './types';

/**
 * Model formularza edycji projektu, walidacja i budowa żądania. Reguły są takie jak w `ProjectUpdateRequestDTO`
 * i `ProjectService.updateProject`, żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */

/** Limity `@Size` z `ProjectUpdateRequestDTO`. `description` (TEXT) nie ma limitu. */
export const PROJECT_LIMITS = {
  projectName: 150,
  installationStreet: 100,
  installationBuildingNumber: 10,
  installationApartmentNumber: 10,
  installationPostalCode: 10,
  installationCity: 100,
} as const;

/** Wszystkie pola `ProjectUpdateRequestDTO` - `PUT` zastępuje cały stan projektu. */
export interface ProjectFormValues {
  clientId: string;
  projectName: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  installationStreet: string;
  installationBuildingNumber: string;
  installationApartmentNumber: string;
  installationPostalCode: string;
  installationCity: string;
}

export type ProjectFormErrors = Partial<Record<keyof ProjectFormValues, string>>;

export interface ProjectSubmitFailure {
  fieldErrors?: ProjectFormErrors;
  formError: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const INVALID_DATE_MESSAGE = 'Podaj poprawną datę.';
export const END_BEFORE_START_MESSAGE =
  'Termin realizacji nie może być wcześniejszy niż data rozpoczęcia.';

export function toFormValues(project: Project): ProjectFormValues {
  return {
    clientId: String(project.clientId),
    projectName: project.projectName,
    description: project.description ?? '',
    // Status spoza enumu backend by odrzucił - trzeba wybrać poprawny.
    status: PROJECT_STATUSES.includes(project.status) ? project.status : '',
    startDate: project.startDate ?? '',
    endDate: project.endDate ?? '',
    installationStreet: project.installationStreet,
    installationBuildingNumber: project.installationBuildingNumber,
    installationApartmentNumber: project.installationApartmentNumber ?? '',
    installationPostalCode: project.installationPostalCode,
    installationCity: project.installationCity,
  };
}

function validateDate(value: string): string | undefined {
  return value === '' || ISO_DATE.test(value) ? undefined : INVALID_DATE_MESSAGE;
}

/** Termin nie może być przed datą rozpoczęcia (`ProjectService.ensureValidDates`); puste daty są dozwolone. */
export function validateDateRange(startDate: string, endDate: string): string | undefined {
  return startDate && endDate && endDate < startDate ? END_BEFORE_START_MESSAGE : undefined;
}

export function validateProjectForm(values: ProjectFormValues): ProjectFormErrors {
  const errors: ProjectFormErrors = {
    clientId: values.clientId === '' ? 'Wybierz klienta.' : undefined,
    projectName: validateText(values.projectName, PROJECT_LIMITS.projectName, true),
    status: values.status === '' ? 'Wybierz status.' : undefined,
    startDate: validateDate(values.startDate),
    endDate: validateDate(values.endDate) ?? validateDateRange(values.startDate, values.endDate),
    installationStreet: validateText(
      values.installationStreet,
      PROJECT_LIMITS.installationStreet,
      true,
    ),
    installationBuildingNumber: validateText(
      values.installationBuildingNumber,
      PROJECT_LIMITS.installationBuildingNumber,
      true,
    ),
    installationApartmentNumber: validateText(
      values.installationApartmentNumber,
      PROJECT_LIMITS.installationApartmentNumber,
      false,
    ),
    installationPostalCode: validateText(
      values.installationPostalCode,
      PROJECT_LIMITS.installationPostalCode,
      true,
    ),
    installationCity: validateText(values.installationCity, PROJECT_LIMITS.installationCity, true),
  };
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as ProjectFormErrors;
}

function trimToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** Body `PUT` - komplet pól `ProjectUpdateRequestDTO`, także niezmienionych. */
export function toProjectRequest(values: ProjectFormValues): ProjectUpdateRequest {
  return {
    clientId: Number(values.clientId),
    projectName: values.projectName.trim(),
    description: trimToNull(values.description),
    status: values.status as ProjectStatus,
    startDate: values.startDate || null,
    endDate: values.endDate || null,
    installationStreet: values.installationStreet.trim(),
    installationBuildingNumber: values.installationBuildingNumber.trim(),
    installationApartmentNumber: trimToNull(values.installationApartmentNumber),
    installationPostalCode: values.installationPostalCode.trim(),
    installationCity: values.installationCity.trim(),
  };
}

/** Czy wartości formularza różnią się od zapisanych (porównanie po normalizacji jak przy zapisie). */
export function isFormDirty(values: ProjectFormValues, initial: ProjectFormValues): boolean {
  return (Object.keys(initial) as (keyof ProjectFormValues)[]).some(
    (key) => values[key].trim() !== initial[key].trim(),
  );
}

/** Komunikaty `ProjectService` z pola `detail`, które dotyczą konkretnego pola formularza. */
const DETAIL_FIELD_ERRORS: readonly (readonly [pattern: RegExp, errors: ProjectFormErrors])[] = [
  [
    /^Client is set as inactive/,
    { clientId: 'Wybrany klient jest nieaktywny - projekt można przenieść tylko do aktywnego.' },
  ],
  [/^Client with id .* not found/, { clientId: 'Wybrany klient już nie istnieje.' }],
  [/^End date cannot be before start date/, { endDate: END_BEFORE_START_MESSAGE }],
];

/** Wynik nieudanego zapisu (`PUT` albo `PATCH`): błędy pól albo komunikat ogólny. */
export function toSubmitFailure(error: unknown): ProjectSubmitFailure {
  if (!isApiError(error)) {
    return { formError: getErrorMessage(error) };
  }
  if (Object.keys(error.fieldErrors).length > 0) {
    return { fieldErrors: error.fieldErrors, formError: VALIDATION_SUMMARY };
  }
  const detail = getErrorDetail(error) ?? '';
  const fieldErrors = DETAIL_FIELD_ERRORS.find(([pattern]) => pattern.test(detail))?.[1];
  if (fieldErrors) {
    return { fieldErrors, formError: VALIDATION_SUMMARY };
  }
  if (error.isNotFound) {
    return { formError: 'Ten projekt już nie istnieje. Mógł zostać usunięty.' };
  }
  if (error.isConflict) {
    return {
      formError:
        'Nie udało się zapisać projektu, ponieważ koliduje z innymi danymi. Odśwież dane i spróbuj ponownie.',
    };
  }
  return { formError: getErrorMessage(error) };
}
