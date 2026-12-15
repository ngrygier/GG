import { QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/ApiError';

const MAX_QUERY_RETRIES = 2;

/**
 * Ponawiamy tylko błędy przejściowe (sieć, 5xx). Błędy 4xx (walidacja, 401, 403, 404, 409) dadzą przy
 * ponowieniu ten sam wynik, więc są zwracane od razu.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.isClientError) {
    return false;
  }
  return failureCount < MAX_QUERY_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
      mutations: {
        // Mutacje (POST/PUT/PATCH/DELETE) nie są idempotentne w ogólności - bez automatycznych ponowień.
        retry: false,
      },
    },
  });
}
