/**
 * Wspólny format list z paginacją - odpowiednik `pl.gg.crm.common.pagination.PageResponse`.
 * Strony liczone od 0. Zwracają go m.in. `GET /api/employees` i `GET /api/tasks`; `GET /api/clients` zwraca
 * jeszcze zwykłą tablicę.
 */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** Parametry paginacji zgodne z `PageRequests` backendu (size 1-100, sort `pole` lub `pole,asc|desc`). */
export interface PageParams {
  page?: number;
  size?: number;
  sort?: string;
}
