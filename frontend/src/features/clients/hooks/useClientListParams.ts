import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { compactFilters, parseClientFilters, toSearchParams } from '../clientFilters';
import type { ClientListFilters } from '../types';

interface SetFiltersOptions {
  /** `true` dla zmian w trakcie pisania (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry listy klientów przechowywane w adresie URL (źródło prawdy dla zapytania do API). */
export function useClientListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => compactFilters(parseClientFilters(searchParams)), [searchParams]);

  const setFilters = useCallback(
    (next: ClientListFilters, options: SetFiltersOptions = {}) => {
      setSearchParams(toSearchParams(next), { replace: options.replace ?? false });
    },
    [setSearchParams],
  );

  return { filters, setFilters };
}
