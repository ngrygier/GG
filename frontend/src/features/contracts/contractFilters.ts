import {
  CONTRACT_SORTS,
  CONTRACT_STATUSES,
  type ContractListView,
  type ContractSort,
} from './types';

/**
 * Strona, kolejność i filtr statusu listy umów <-> parametry adresu URL. Backend obsługuje tylko stronę
 * i kolejność; status jest filtrowany w przeglądarce (zob. `useContractList`).
 */

/** Domyślna kolejność listy - najnowsze (jak `ContractService.DEFAULT_SORT`). */
export const DEFAULT_SORT: ContractSort = 'id,desc';

export function isContractSort(value: string): value is ContractSort {
  return (CONTRACT_SORTS as readonly string[]).includes(value);
}

/** Kolejność z adresu URL; domyślna nie trafia do adresu ani do zapytania - backend stosuje ją sam. */
export function parseSort(params: URLSearchParams): ContractSort | undefined {
  return CONTRACT_SORTS.find((sort) => sort !== DEFAULT_SORT && sort === params.get('sort'));
}

/** Filtr statusu z adresu URL; nieznana wartość = wszystkie umowy. */
export function parseStatus(params: URLSearchParams) {
  return CONTRACT_STATUSES.find((status) => status === params.get('status'));
}

/** Strona z adresu URL (`page` od 0, jak w API). Niepoprawna wartość = pierwsza strona. */
export function parsePage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^\d{1,6}$/.test(page) ? Number(page) : 0;
}

export function toSearchParams({ page, sort, status }: ContractListView): URLSearchParams {
  const params = new URLSearchParams();
  if (status) {
    params.set('status', status);
  }
  if (sort && sort !== DEFAULT_SORT) {
    params.set('sort', sort);
  }
  if (page > 0) {
    params.set('page', String(page));
  }
  return params;
}
