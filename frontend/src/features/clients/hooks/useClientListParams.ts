import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { compactFilters, parseClientFilters, parsePage, toSearchParams } from '../clientFilters';
import type { ClientListFilters } from '../types';

interface NavigationOptions {
  /** `true` dla zmian w trakcie pisania i korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry, sortowanie i strona listy klientów przechowywane w adresie URL (źródło prawdy dla zapytania do API). */
export function useClientListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => compactFilters(parseClientFilters(searchParams)), [searchParams]);
  const page = parsePage(searchParams);

  /** Zmiana filtrów, wyszukiwania lub sortowania - zawsze wraca na pierwszą stronę. */
  const setFilters = useCallback(
    (next: ClientListFilters, options: NavigationOptions = {}) => {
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
