import { getErrorDetail, getErrorMessage, getFieldErrors } from '@/api/errorMessages';
import { isApiError } from '@/api/ApiError';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ClientsListStateProps {
  isPending: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

function describeError(error: unknown): string | undefined {
  // 400 z filtrów - pokazujemy komunikaty pól z backendu (np. "phone: must contain at least one digit").
  const fieldErrors = Object.entries(getFieldErrors(error));
  if (fieldErrors.length > 0) {
    return fieldErrors.map(([field, message]) => `${field}: ${message}`).join('; ');
  }
  return getErrorDetail(error);
}

/**
 * Zawartość tabeli zamiast wierszy: błąd, ładowanie, brak wyników albo brak klientów.
 * Renderowany tylko wtedy, gdy nie ma wierszy do pokazania.
 */
export function ClientsListState({
  isPending,
  error,
  hasFilters,
  onRetry,
  onClearFilters,
}: ClientsListStateProps) {
  if (error) {
    const canRetry = !isApiError(error) || !error.isClientError;
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        description={describeError(error)}
        action={
          canRetry ? (
            <Button variant="ghost" onClick={onRetry}>
              Spróbuj ponownie
            </Button>
          ) : hasFilters ? (
            <Button variant="ghost" onClick={onClearFilters}>
              Wyczyść filtry
            </Button>
          ) : undefined
        }
      />
    );
  }
  if (isPending) {
    return <StateMessage variant="loading" title="Ładowanie klientów…" />;
  }
  if (hasFilters) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description="Żaden klient nie pasuje do wyszukiwania lub wybranych filtrów."
        action={
          <Button variant="ghost" onClick={onClearFilters}>
            Wyczyść filtry
          </Button>
        }
      />
    );
  }
  return (
    <StateMessage
      variant="empty"
      title="Brak klientów"
      description="W systemie nie ma jeszcze żadnych klientów."
    />
  );
}
