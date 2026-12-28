import { useMutation } from '@tanstack/react-query';
import { resetEmployeePassword } from '../api';

/**
 * Reset hasła pracownika przez administratora. Dane pracownika się nie zmieniają, więc cache zostaje bez zmian.
 * `gcTime: 0` - odpowiedź zawiera hasło tymczasowe, więc nie zostaje w cache po zamknięciu okna.
 */
export function useResetEmployeePassword() {
  return useMutation({
    mutationFn: (id: number) => resetEmployeePassword(id),
    gcTime: 0,
  });
}
