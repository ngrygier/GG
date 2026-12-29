import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { parsePage, parseSort, parseStatus, toSearchParams } from '../contractFilters';
import type { ContractSort, ContractStatus } from '../types';

interface NavigationOptions {
  /** `true` dla korekt adresu (bez zaśmiecania historii przeglądarki). */
  replace?: boolean;
}

/** Strona, kolejność i filtr statusu listy umów przechowywane w adresie URL (źródło prawdy dla zapytań). */
export function useContractListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const sort = parseSort(searchParams);
  const status = parseStatus(searchParams);
  const page = parsePage(searchParams);

  /** Zmiana kolejności zawsze wraca na pierwszą stronę. */
  const setSort = useCallback(
    (next: ContractSort | undefined) => {
      setSearchParams(toSearchParams({ sort: next, status, page: 0 }));
    },
    [setSearchParams, status],
  );

  /** Zmiana filtra statusu zawsze wraca na pierwszą stronę. */
  const setStatus = useCallback(
    (next: ContractStatus | undefined) => {
      setSearchParams(toSearchParams({ sort, status: next, page: 0 }));
    },
    [setSearchParams, sort],
  );

  const setPage = useCallback(
    (next: number, { replace = false }: NavigationOptions = {}) => {
      setSearchParams(toSearchParams({ sort, status, page: next }), { replace });
    },
    [setSearchParams, sort, status],
  );

  return { sort, status, page, setSort, setStatus, setPage };
}
