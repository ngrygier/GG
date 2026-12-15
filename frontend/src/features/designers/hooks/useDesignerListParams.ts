import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseDesignerFilters, toSearchParams } from '../designerFilters';
import type { DesignerListFilters } from '../types';

interface SetFiltersOptions {
  /** `true` dla zmian w trakcie pisania (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry listy projektantów przechowywane w adresie URL (źródło prawdy dla zapytania do API). */
export function useDesignerListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseDesignerFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: DesignerListFilters, options: SetFiltersOptions = {}) => {
      setSearchParams(toSearchParams(next), { replace: options.replace ?? false });
    },
    [setSearchParams],
  );

  return { filters, setFilters };
}
