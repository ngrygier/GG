import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface OffersListStateProps {
  isPending: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

/** Zawartość tabeli zamiast wierszy: błąd, ładowanie, brak wyników albo brak ofert. */
export function OffersListState({
  isPending,
  error,
  hasFilters,
  onRetry,
  onClearFilters,
}: OffersListStateProps) {
  const clearButton = (
    <Button variant="ghost" onClick={onClearFilters}>
      Wyczyść filtry
    </Button>
  );

  if (error) {
    // 400 - zakres dat lub kwot z adresu URL odrzucony przez backend; ponowienie nic nie da.
    const isBadRequest = isApiError(error) && error.status === 400;
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        description={isBadRequest ? 'Sprawdź zakresy dat i kwot w filtrach listy.' : undefined}
        action={
          isBadRequest ? (
            clearButton
          ) : (
            <Button variant="ghost" onClick={onRetry}>
              Spróbuj ponownie
            </Button>
          )
        }
      />
    );
  }
  if (isPending) {
    return <StateMessage variant="loading" title="Ładowanie ofert…" />;
  }
  if (hasFilters) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description="Żadna oferta nie pasuje do wyszukiwania lub wybranych filtrów."
        action={clearButton}
      />
    );
  }
  return (
    <StateMessage
      variant="empty"
      title="Brak ofert"
      description="W systemie nie ma jeszcze żadnych ofert."
    />
  );
}
