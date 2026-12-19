import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseEmployeeFilters, parsePage, toSearchParams } from '../employeeFilters';
import type { EmployeeListFilters } from '../types';

interface NavigationOptions {
  /** `true` dla zmian w trakcie pisania i korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry, sortowanie i strona listy pracowników przechowywane w adresie URL. */
export function useEmployeeListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseEmployeeFilters(searchParams), [searchParams]);
  const page = parsePage(searchParams);

  /** Zmiana filtrów, wyszukiwania lub sortowania - zawsze wraca na pierwszą stronę. */
  const setFilters = useCallback(
    (next: EmployeeListFilters, options: NavigationOptions = {}) => {
      setSearchParams(toSearchParams({ ...next, page: 0 }), {
        replace: options.replace ?? false,
      });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (next: number, options: NavigationOptions = {}) => {
      setSearchParams(toSearchParams({ ...filters, page: next }), {
        replace: options.replace ?? false,
      });
    },
    [setSearchParams, filters],
  );

  return { filters, page, setFilters, setPage };
}
