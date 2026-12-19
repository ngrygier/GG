import { getErrorMessage } from '@/api/errorMessages';
import { isApiError } from '@/api/ApiError';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';
import { describeClientListError } from '../clientListError';

interface ClientsListStateProps {
  isPending: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  /** Lista bez filtrów i z domyślnym sortowaniem - wyjście z błędu 400 (np. niepoprawny link). */
  onReset: () => void;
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
  onReset,
}: ClientsListStateProps) {
  if (error) {
    const canRetry = !isApiError(error) || !error.isClientError;
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        description={describeClientListError(error)}
        action={
          canRetry ? (
            <Button variant="ghost" onClick={onRetry}>
              Spróbuj ponownie
            </Button>
          ) : error.status === 400 ? (
            <Button variant="ghost" onClick={onReset}>
              Wyczyść filtry i sortowanie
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
