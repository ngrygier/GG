import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { fetchAllEmployees } from '../api';
import { projectKeys } from '../queryKeys';

const STORAGE_PREFIX = 'crm.projectChat.employeeId.';
const EMPLOYEES_STALE_MS = 5 * 60_000;

function readStored(key: string | null): number | null {
  if (!key) {
    return null;
  }
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Id pracownika zalogowanego użytkownika - do wyróżnienia własnych wiadomości na czacie. Token zawiera tylko
 * id KONTA (`sub` = `users.user_id`), a autor wiadomości to PRACOWNIK, więc:
 *  - z `EMPLOYEE_READ` id pracownika wynika z listy pracowników (`EmployeeResponseDTO.userId`),
 *  - bez niego - z autora pierwszej wiadomości wysłanej przez użytkownika (ustala go serwer), zapamiętanego
 *    w przeglądarce dla tego konta.
 * Służy wyłącznie do wyglądu czatu, nie do kontroli dostępu.
 */
export function useCurrentEmployeeId() {
  const { session } = useAuth();
  const subject = session?.claims.subject ?? null;
  const storageKey = subject ? `${STORAGE_PREFIX}${subject}` : null;
  const canReadEmployees = hasPermission(session, Permissions.EMPLOYEE_READ);

  const employeesQuery = useQuery({
    queryKey: projectKeys.employees(),
    queryFn: ({ signal }) => fetchAllEmployees(signal),
    staleTime: EMPLOYEES_STALE_MS,
    enabled: canReadEmployees && subject !== null,
  });
  const fromDirectory =
    employeesQuery.data?.find((employee) => String(employee.userId) === subject)?.id ?? null;

  const [stored, setStored] = useState(() => readStored(storageKey));

  /** Zapamiętuje autora wiadomości wysłanej przez zalogowanego użytkownika. */
  const remember = useCallback(
    (employeeId: number) => {
      setStored(employeeId);
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, String(employeeId));
        } catch {
          // Brak dostępu do localStorage - id zostaje tylko w pamięci strony.
        }
      }
    },
    [storageKey],
  );

  return { employeeId: fromDirectory ?? stored, remember };
}
