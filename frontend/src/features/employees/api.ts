import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import type {
  Employee,
  EmployeeCreated,
  EmployeeCreateRequest,
  EmployeePosition,
  EmployeeTask,
  EmployeeTaskSummary,
  EmployeeUpdateRequest,
} from './types';

const EMPLOYEES_PATH = '/api/employees';
const TASKS_PATH = '/api/tasks';

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

function fetchEmployeesPage(
  page: number,
  position: EmployeePosition | undefined,
  signal?: AbortSignal,
): Promise<PageResponse<Employee>> {
  return http.get<PageResponse<Employee>>(EMPLOYEES_PATH, {
    query: { position, page, size: MAX_PAGE_SIZE },
    signal,
  });
}

/**
 * `GET /api/employees` - wszyscy pracownicy na danym stanowisku, w kolejności backendu (nazwisko, imię).
 * Wymaga `EMPLOYEE_READ`.
 *
 * Pobierane są wszystkie strony (do 100 osób to jedno żądanie), bo wyszukiwarka działa na całej liście:
 * backend ma tylko osobne parametry `firstName` i `lastName` łączone AND, więc jednym polem nie da się
 * znaleźć osoby "po imieniu albo nazwisku".
 */
export async function fetchEmployees(
  position: EmployeePosition | undefined,
  signal?: AbortSignal,
): Promise<Employee[]> {
  const firstPage = await fetchEmployeesPage(0, position, signal);
  const otherPages = await Promise.all(
    Array.from({ length: Math.max(firstPage.totalPages - 1, 0) }, (_, index) =>
      fetchEmployeesPage(index + 1, position, signal),
    ),
  );
  return [firstPage, ...otherPages].flatMap((page) => page.content);
}

/** `GET /api/employees/{id}` - 404, gdy pracownik nie istnieje. Wymaga `EMPLOYEE_READ`. */
export function fetchEmployee(id: number, signal?: AbortSignal): Promise<Employee> {
  return http.get<Employee>(`${EMPLOYEES_PATH}/${id}`, { signal });
}

/**
 * `POST /api/employees` - pracownik razem z kontem użytkownika. 201 z loginem i hasłem tymczasowym;
 * 400 z błędami pól; 409, gdy e-mail jest już zajęty. Wymaga `EMPLOYEE_CREATE`.
 */
export function createEmployee(request: EmployeeCreateRequest): Promise<EmployeeCreated> {
  return http.post<EmployeeCreated>(EMPLOYEES_PATH, request);
}

/** `PUT /api/employees/{id}` - 409 przy zmianie stanowiska ostatniego właściciela. Wymaga `EMPLOYEE_UPDATE`. */
export function updateEmployee(id: number, request: EmployeeUpdateRequest): Promise<Employee> {
  return http.put<Employee>(`${EMPLOYEES_PATH}/${id}`, request);
}

/**
 * `DELETE /api/employees/{id}` - usuwa pracownika i jego konto. 409 dla właściciela, 404, gdy już nie istnieje.
 * Wymaga `EMPLOYEE_DELETE`.
 */
export function deleteEmployee(id: number): Promise<void> {
  return http.delete<void>(`${EMPLOYEES_PATH}/${id}`);
}

/** `GET /api/tasks/summary?employeeId=` - liczba zadań pracownika. Wymaga `TASK_VIEW_ALL`. */
export function fetchEmployeeTaskSummary(
  employeeId: number,
  signal?: AbortSignal,
): Promise<EmployeeTaskSummary> {
  return http.get<EmployeeTaskSummary>(`${TASKS_PATH}/summary`, { query: { employeeId }, signal });
}

/** `GET /api/tasks` - niezakończone zadania pracownika, najbliższe terminy pierwsze. Wymaga `TASK_VIEW_ALL`. */
export async function fetchEmployeeOpenTasks(
  employeeId: number,
  size: number,
  signal?: AbortSignal,
): Promise<EmployeeTask[]> {
  const page = await http.get<PageResponse<EmployeeTask>>(TASKS_PATH, {
    query: { employeeId, completed: false, size },
    signal,
  });
  return page.content;
}
