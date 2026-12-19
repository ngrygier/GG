import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parsePage, toSearchParams } from '../filters';

interface NavigationOptions {
  /** `true` dla zmian w trakcie pisania i korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/**
 * Filtry i strona listy przechowywane w adresie URL (źródło prawdy dla zapytania do API).
 * `parse` musi mieć stałą referencję (funkcja spoza komponentu).
 */
export function useListParams<T extends object>(parse: (params: URLSearchParams) => T) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parse(searchParams), [parse, searchParams]);
  const page = parsePage(searchParams);

  /** Zmiana filtrów lub wyszukiwania zawsze wraca na pierwszą stronę. */
  const setFilters = useCallback(
    (next: T, options: NavigationOptions = {}) => {
      setSearchParams(toSearchParams(next, 0), { replace: options.replace ?? false });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (next: number, options: NavigationOptions = {}) => {
      setSearchParams(toSearchParams(filters, next), { replace: options.replace ?? false });
    },
    [setSearchParams, filters],
  );

  return { filters, page, setFilters, setPage };
}
