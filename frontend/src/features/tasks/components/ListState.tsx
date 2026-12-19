import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage, getFieldErrors } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ListStateTexts {
  loading: string;
  empty: string;
  emptyDescription: string;
  noResults: string;
  /** Wyjaśnienie odpowiedzi 403, gdy zakładka jest dostępna, a danych nie można pobrać. */
  forbidden?: string;
}

interface ListStateProps {
  texts: ListStateTexts;
  isPending: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

function describeError(error: unknown, forbidden: string | undefined): string | undefined {
  if (forbidden && isApiError(error) && error.isForbidden) {
    return forbidden;
  }
  const fieldErrors = Object.entries(getFieldErrors(error));
  return fieldErrors.length > 0
    ? fieldErrors.map(([field, message]) => `${field}: ${message}`).join('; ')
    : getErrorDetail(error);
}

/** Komunikat zamiast listy: błąd, ładowanie, brak wyników albo pusta lista. */
export function ListState({
  texts,
  isPending,
  error,
  hasFilters,
  onRetry,
  onClearFilters,
}: ListStateProps) {
  const clearButton = (
    <Button variant="ghost" onClick={onClearFilters}>
      Wyczyść filtry
    </Button>
  );

  if (error) {
    const canRetry = !isApiError(error) || !error.isClientError;
    const retryButton = (
      <Button variant="ghost" onClick={onRetry}>
        Spróbuj ponownie
      </Button>
    );
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        description={describeError(error, texts.forbidden)}
        action={canRetry ? retryButton : hasFilters ? clearButton : undefined}
      />
    );
  }
  if (isPending) {
    return <StateMessage variant="loading" title={texts.loading} />;
  }
  if (hasFilters) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description={texts.noResults}
        action={clearButton}
      />
    );
  }
  return <StateMessage variant="empty" title={texts.empty} description={texts.emptyDescription} />;
}
