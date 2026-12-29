import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseOfferFilters, parsePage, toSearchParams } from '../offerFilters';
import type { OfferListFilters } from '../types';

interface NavigationOptions {
  /** `true` dla zmian w trakcie pisania i korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Filtry i strona listy ofert przechowywane w adresie URL (źródło prawdy dla zapytania do API). */
export function useOfferListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseOfferFilters(searchParams), [searchParams]);
  const page = parsePage(searchParams);

  /** Zmiana filtrów lub wyszukiwania zawsze wraca na pierwszą stronę. */
  const setFilters = useCallback(
    (next: OfferListFilters, { replace = false }: NavigationOptions = {}) => {
      setSearchParams(toSearchParams({ ...next, page: 0 }), { replace });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (next: number, { replace = false }: NavigationOptions = {}) => {
      setSearchParams(toSearchParams({ ...filters, page: next }), { replace });
    },
    [setSearchParams, filters],
  );

  return { filters, page, setFilters, setPage };
}
