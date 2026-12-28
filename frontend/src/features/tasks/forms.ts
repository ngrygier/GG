import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { toDateTimeInput, toInstant, validateDateTimeInput } from './dateTime';
import type { Announcement, AnnouncementRequest, MyTaskRequest, Task, TaskRequest } from './types';

/**
 * Modele formularzy zadania i ogłoszenia, walidacja i budowa żądań. Reguły i limity są takie jak w
 * `TaskRequestDTO` i `AnnouncementRequestDTO`.
 */
export const TASK_LIMITS = { name: 255, description: 5000 } as const;
export const ANNOUNCEMENT_LIMITS = { title: 200, content: 10_000 } as const;

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export interface SubmitFailure<T> {
  fieldErrors?: FormErrors<T>;
  formError: string;
}

export interface TaskFormValues {
  name: string;
  description: string;
  /** Id wybranych pracowników w kolejności wyboru. */
  employeeIds: readonly string[];
  projectId: string;
  /** Wartość pola `datetime-local`; pusty tekst = bez terminu. */
  deadline: string;
}

export interface AnnouncementFormValues {
  title: string;
  content: string;
  expiresAt: string;
}

export const EMPTY_TASK_FORM: TaskFormValues = {
  name: '',
  description: '',
  employeeIds: [],
  projectId: '',
  deadline: '',
};

export const EMPTY_ANNOUNCEMENT_FORM: AnnouncementFormValues = {
  title: '',
  content: '',
  expiresAt: '',
};

export const VALIDATION_SUMMARY = 'Popraw zaznaczone pola i spróbuj ponownie.';

const REQUIRED = 'To pole jest wymagane.';

function validateText(value: string, max: number): string | undefined {
  const trimmed = value.trim();
  if (trimmed === '') {
    return REQUIRED;
  }
  return trimmed.length > max ? `Maksymalnie ${max} znaków.` : undefined;
}

function onlyErrors<T>(errors: FormErrors<T>): FormErrors<T> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as FormErrors<T>;
}

export function validateTaskForm(values: TaskFormValues): FormErrors<TaskFormValues> {
  return onlyErrors<TaskFormValues>({
    name: validateText(values.name, TASK_LIMITS.name),
    description: validateText(values.description, TASK_LIMITS.description),
    employeeIds:
      values.employeeIds.length === 0 ? 'Wybierz co najmniej jednego pracownika.' : undefined,
    deadline: validateDateTimeInput(values.deadline),
  });
}

/** Własne zadanie (`MyTaskRequestDTO`) - bez pracowników, reszta reguł jak w {@link validateTaskForm}. */
export function validateMyTaskForm(values: TaskFormValues): FormErrors<TaskFormValues> {
  return onlyErrors<TaskFormValues>({ ...validateTaskForm(values), employeeIds: undefined });
}

/** @param publishedAt data publikacji edytowanego ogłoszenia; `null` dla nowego (publikacja teraz) */
export function validateAnnouncementForm(
  values: AnnouncementFormValues,
  publishedAt: string | null,
): FormErrors<AnnouncementFormValues> {
  let expiresAt = validateDateTimeInput(values.expiresAt);
  const instant = expiresAt ? null : toInstant(values.expiresAt, null);
  if (instant !== null) {
    const published = publishedAt === null ? Date.now() : Date.parse(publishedAt);
    if (Date.parse(instant) <= published) {
      expiresAt = 'Data wygaśnięcia musi być późniejsza niż data publikacji.';
    }
  }
  return onlyErrors<AnnouncementFormValues>({
    title: validateText(values.title, ANNOUNCEMENT_LIMITS.title),
    content: validateText(values.content, ANNOUNCEMENT_LIMITS.content),
    expiresAt,
  });
}

export function toTaskFormValues(task: Task): TaskFormValues {
  return {
    name: task.name,
    description: task.description,
    employeeIds: task.employees.map((employee) => String(employee.id)),
    projectId: task.project ? String(task.project.id) : '',
    deadline: toDateTimeInput(task.deadline),
  };
}

export function toAnnouncementFormValues(announcement: Announcement): AnnouncementFormValues {
  return {
    title: announcement.title,
    content: announcement.content,
    expiresAt: toDateTimeInput(announcement.expiresAt),
  };
}

export function toTaskRequest(
  values: TaskFormValues,
  originalDeadline: string | null = null,
): TaskRequest {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    employeeIds: values.employeeIds.map(Number),
    projectId: values.projectId === '' ? null : Number(values.projectId),
    deadline: toInstant(values.deadline, originalDeadline),
  };
}

/** Żądanie `POST /api/tasks/my` - bez `employeeIds`, przypisanego ustala serwer. */
export function toMyTaskRequest(values: TaskFormValues): MyTaskRequest {
  const { employeeIds: _employeeIds, ...request } = toTaskRequest(values);
  return request;
}

export function toAnnouncementRequest(
  values: AnnouncementFormValues,
  originalExpiresAt: string | null = null,
): AnnouncementRequest {
  return {
    title: values.title.trim(),
    content: values.content.trim(),
    expiresAt: toInstant(values.expiresAt, originalExpiresAt),
  };
}

/** Reguły `@AssertTrue` backendu -> pola formularza, których dotyczą. */
const SERVER_FIELD_ALIASES: Readonly<Record<string, string>> = {
  deadlineSupported: 'deadline',
  expiresAtSupported: 'expiresAt',
};

/** Wynik nieudanego zapisu: błędy pól (400) albo komunikat ogólny z przyczyną podaną przez backend. */
export function toSubmitFailure<T>(error: unknown): SubmitFailure<T> {
  const fieldErrors = isApiError(error) ? Object.entries(error.fieldErrors) : [];
  if (fieldErrors.length > 0) {
    return {
      fieldErrors: Object.fromEntries(
        fieldErrors.map(([field, message]) => [SERVER_FIELD_ALIASES[field] ?? field, message]),
      ) as FormErrors<T>,
      formError: VALIDATION_SUMMARY,
    };
  }
  const detail = getErrorDetail(error);
  const message = getErrorMessage(error);
  const withDetail = detail && isApiError(error) && error.isClientError && !error.isForbidden;
  return { formError: withDetail ? `${message} ${detail}` : message };
}
