import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseDesignerFilters, parsePage, toSearchParams } from '../designerFilters';
import type { DesignerListFilters } from '../types';

interface NavigationOptions {
  /** `true` dla zmian w trakcie pisania i korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry, sortowanie i strona listy projektantów przechowywane w adresie URL (źródło prawdy dla zapytania do API). */
export function useDesignerListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseDesignerFilters(searchParams), [searchParams]);
  const page = parsePage(searchParams);

  /** Zmiana filtrów, wyszukiwania lub sortowania - zawsze wraca na pierwszą stronę. */
  const setFilters = useCallback(
    (next: DesignerListFilters, options: NavigationOptions = {}) => {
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
