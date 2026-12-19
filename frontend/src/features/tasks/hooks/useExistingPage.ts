import { useEffect } from 'react';
import type { PageResponse } from '@/api/types';

/**
 * Gdy strona z adresu już nie istnieje (np. usunięto jej ostatni element), przechodzi na ostatnią dostępną.
 * Zwraca `true` w trakcie tego przejścia.
 */
export function useExistingPage(
  response: PageResponse<unknown> | undefined,
  isPlaceholderData: boolean,
  page: number,
  setPage: (page: number, options: { replace: boolean }) => void,
): boolean {
  const lastPage = Math.max((response?.totalPages ?? 0) - 1, 0);
  const isMissing = response !== undefined && !isPlaceholderData && page > lastPage;

  useEffect(() => {
    if (isMissing) {
      setPage(lastPage, { replace: true });
    }
  }, [isMissing, lastPage, setPage]);

  return isMissing;
}
