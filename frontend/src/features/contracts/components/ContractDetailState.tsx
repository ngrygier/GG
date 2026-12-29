import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ContractDetailStateProps {
  /** Identyfikator w adresie nie może być poprawnym id. */
  isInvalidId: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Komunikat zamiast szczegółów lub formularza edycji: nie znaleziono, błąd, ładowanie. */
export function ContractDetailState({ isInvalidId, error, onRetry }: ContractDetailStateProps) {
  if (isInvalidId || (isApiError(error) && error.isNotFound)) {
    return (
      <StateMessage
        variant="empty"
        title="Nie znaleziono umowy"
        description="Umowa o podanym identyfikatorze nie istnieje lub została usunięta."
      />
    );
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
  return <StateMessage variant="loading" title="Ładowanie umowy…" />;
}
