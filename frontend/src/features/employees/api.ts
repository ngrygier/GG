import { http } from '@/api/httpClient';
import type { PageResponse } from '@/api/types';
import { DEFAULT_SORT, searchEmployees } from './employeeFilters';
import type {
  Employee,
  EmployeeCreated,
  EmployeeCreateRequest,
  EmployeeListParams,
  EmployeePasswordReset,
  EmployeeTask,
  EmployeeTaskSummary,
  EmployeeUpdateRequest,
} from './types';

const EMPLOYEES_PATH = '/api/employees';
const TASKS_PATH = '/api/tasks';

/** `PageRequests.MAX_SIZE` backendu. */
const MAX_PAGE_SIZE = 100;

/** Stała liczba pracowników na stronie listy. */
export const EMPLOYEES_PAGE_SIZE = 10;

type EmployeesQuery = Omit<EmployeeListParams, 'q'>;

function fetchEmployeesPage(
  params: EmployeesQuery,
  size: number,
  signal?: AbortSignal,
): Promise<PageResponse<Employee>> {
  return http.get<PageResponse<Employee>>(EMPLOYEES_PATH, {
    query: { ...params, sort: params.sort ?? DEFAULT_SORT, size },
    signal,
  });
}

/**
 * Strona wyników wyszukiwarki. Backend ma tylko osobne parametry `firstName` i `lastName` łączone AND, więc jednym
 * polem nie da się w nim znaleźć osoby "po imieniu albo nazwisku" - przeszukujemy całą listę (do 100 osób to jedno
 * żądanie) i zwracamy ten sam `PageResponse`, co backend.
 * TODO: gdy `GET /api/employees` dostanie parametr `q` (jak `GET /api/clients`), usunąć i wysyłać `q` do API.
 */
async function searchEmployeesPage(
  query: string,
  { page, ...filters }: EmployeesQuery,
  signal?: AbortSignal,
): Promise<PageResponse<Employee>> {
  const firstPage = await fetchEmployeesPage({ ...filters, page: 0 }, MAX_PAGE_SIZE, signal);
  const otherPages = await Promise.all(
    Array.from({ length: Math.max(firstPage.totalPages - 1, 0) }, (_, index) =>
      fetchEmployeesPage({ ...filters, page: index + 1 }, MAX_PAGE_SIZE, signal),
    ),
  );
  const matching = searchEmployees(
    [firstPage, ...otherPages].flatMap((response) => response.content),
    query,
  );
  const size = EMPLOYEES_PAGE_SIZE;
  const totalPages = Math.ceil(matching.length / size);
  return {
    content: matching.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: matching.length,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
    hasNext: page < totalPages - 1,
    hasPrevious: page > 0,
  };
}

/**
 * `GET /api/employees` - jedna strona pracowników. Filtr stanowiska, sortowanie i podział na strony wykonuje backend;
 * wyjątkiem jest wyszukiwarka (zob. `searchEmployeesPage`). Wymaga `EMPLOYEE_READ`.
 */
export function fetchEmployees(
  { q, ...params }: EmployeeListParams,
  signal?: AbortSignal,
): Promise<PageResponse<Employee>> {
  return q
    ? searchEmployeesPage(q, params, signal)
    : fetchEmployeesPage(params, EMPLOYEES_PAGE_SIZE, signal);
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
 * `POST /api/employees/{id}/reset-password` - nowe hasło tymczasowe; przy następnym logowaniu pracownik musi
 * ustawić własne. Nie zmienia danych pracownika. 409 dla własnego konta i konta nieaktywnego, 404, gdy pracownik
 * nie istnieje. Wymaga `EMPLOYEE_UPDATE`.
 */
export function resetEmployeePassword(id: number): Promise<EmployeePasswordReset> {
  return http.post<EmployeePasswordReset>(`${EMPLOYEES_PATH}/${id}/reset-password`);
}

/**
 * `DELETE /api/employees/{id}` - usuwa pracownika i jego konto. 409 dla właściciela, 404, gdy już nie istnieje.
 * Wymaga `EMPLOYEE_DELETE`.
 */
export function deleteEmployee(id: number): Promise<void> {
  return http.delete<void>(`${EMPLOYEES_PATH}/${id}`);
}

/**
 * `GET /api/tasks/summary?employeeId=` - liczba zadań, wśród których przypisanych jest pracownik.
 * Wymaga `TASK_VIEW_ALL`.
 */
export function fetchEmployeeTaskSummary(
  employeeId: number,
  signal?: AbortSignal,
): Promise<EmployeeTaskSummary> {
  return http.get<EmployeeTaskSummary>(`${TASKS_PATH}/summary`, { query: { employeeId }, signal });
}

/**
 * `GET /api/tasks?employeeId=` - niezakończone zadania, wśród których przypisanych jest pracownik (także razem
 * z innymi osobami), najbliższe terminy pierwsze. Wymaga `TASK_VIEW_ALL`.
 */
export async function fetchEmployeeOpenTasks(
  employeeId: number,
  size: number,
  signal?: AbortSignal,
): Promise<EmployeeTask[]> {
  const page = await http.get<PageResponse<EmployeeTask>>(TASKS_PATH, {
    query: { employeeId, status: ['TO_DO', 'IN_PROGRESS'], size },
    signal,
  });
  return page.content;
}
