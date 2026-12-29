/**
 * Typy modułu Pracownicy - 1:1 z DTO backendu (`pl.gg.crm.dto.employee`, `pl.gg.crm.dto.task`).
 * Bez pól, których backend nie zwraca.
 */

/** `pl.gg.crm.enums.EmployeeRole` - stanowisko wyznacza też uprawnienia pracownika w systemie. */
export const EMPLOYEE_POSITIONS = ['OWNER', 'OFFICE_WORKER', 'PRODUCTION_WORKER'] as const;

export type EmployeePosition = (typeof EMPLOYEE_POSITIONS)[number];

/**
 * `EmployeeResponseDTO` - ten sam kształt w liście i szczegółach. E-mail i login konta nie są zwracane
 * (login tylko raz, w {@link EmployeeCreated}).
 */
export interface Employee {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  /** Znormalizowany przez backend: opcjonalny `+` i cyfry, np. `500123456`. */
  phoneNumber: string;
  /** `LocalDate`, `yyyy-MM-dd`. */
  hireDate: string;
  position: EmployeePosition;
  /** `LocalDate`, `yyyy-MM-dd`; `null` - umowa na czas nieokreślony. */
  contractExpireDate: string | null;
}

/** Wartości `sort` używane na liście: `lastName` oznacza w backendzie nazwisko, a potem imię (`NAME_SORT`). */
export const EMPLOYEE_SORTS = ['lastName,asc', 'lastName,desc'] as const;

export type EmployeeSort = (typeof EMPLOYEE_SORTS)[number];

/**
 * Filtry i sortowanie listy: `position` i `sort` to parametry `GET /api/employees`, `q` nie ma w nim
 * odpowiednika (zob. `searchEmployeesPage`).
 */
export interface EmployeeListFilters {
  q?: string;
  position?: EmployeePosition;
  sort?: EmployeeSort;
}

/** Filtry razem ze stroną listy (od 0). */
export interface EmployeeListParams extends EmployeeListFilters {
  page: number;
}

/** `EmployeeUpdateRequestDTO` - body `PUT /api/employees/{id}`. Konta (e-mail, login) nie da się zmienić. */
export interface EmployeeUpdateRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  hireDate: string;
  /**
   * `null` - umowa na czas nieokreślony. `PUT` zapisuje wszystkie pola, więc pominięcie wartości wyczyściłoby
   * datę - zawsze wysyłamy bieżącą.
   */
  contractExpireDate: string | null;
  position: EmployeePosition;
}

/** `EmployeeCreateRequestDTO` - body `POST /api/employees`. Na `email` zakładane jest konto użytkownika. */
export interface EmployeeCreateRequest extends EmployeeUpdateRequest {
  email: string;
}

/** `EmployeeCreatedResponseDTO` - jedyna odpowiedź z hasłem tymczasowym; później nie da się go odczytać. */
export interface EmployeeCreated {
  employee: Employee;
  username: string;
  temporaryPassword: string;
}

/**
 * `PasswordResetResponseDTO` - odpowiedź resetu hasła przez administratora. Hasło tymczasowe jest zwracane tylko
 * raz (w bazie jest hash), dlatego trzymamy je wyłącznie w stanie okna i nigdzie nie zapisujemy.
 */
export interface EmployeePasswordReset {
  username: string;
  temporaryPassword: string;
}

/** `TaskSummaryResponseDTO` */
export interface EmployeeTaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
}

/** Pola `TaskResponseDTO` używane w profilu pracownika. */
export interface EmployeeTask {
  id: number;
  name: string;
  /** `Instant`; `null`, gdy zadanie nie ma terminu. */
  deadline: string | null;
  project: { id: number; name: string } | null;
}
