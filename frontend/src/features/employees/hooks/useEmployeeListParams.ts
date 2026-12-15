import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseEmployeeFilters, toSearchParams } from '../employeeFilters';
import type { EmployeeListFilters } from '../types';

interface SetFiltersOptions {
  /** `true` dla zmian w trakcie pisania (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry listy pracowników przechowywane w adresie URL. */
export function useEmployeeListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseEmployeeFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: EmployeeListFilters, options: SetFiltersOptions = {}) => {
      setSearchParams(toSearchParams(next), { replace: options.replace ?? false });
    },
    [setSearchParams],
  );

  return { filters, setFilters };
}
