import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface DetailStateProps {
  /** Identyfikator w adresie nie może być poprawnym id. */
  isInvalidId: boolean;
  error: unknown;
  loadingTitle: string;
  notFoundTitle: string;
  notFoundDescription: string;
  onRetry: () => void;
}

/** Komunikat zamiast szczegółów lub formularza edycji: nie znaleziono, błąd, ładowanie. */
export function DetailState({
  isInvalidId,
  error,
  loadingTitle,
  notFoundTitle,
  notFoundDescription,
  onRetry,
}: DetailStateProps) {
  if (isInvalidId || (isApiError(error) && error.isNotFound)) {
    return <StateMessage variant="empty" title={notFoundTitle} description={notFoundDescription} />;
  }
  if (error) {
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        description={getErrorDetail(error)}
        action={
          <Button variant="ghost" onClick={onRetry}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  }
  return <StateMessage variant="loading" title={loadingTitle} />;
}
