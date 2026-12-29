import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ProjectDetailStateProps {
  /** Identyfikator w adresie nie może być poprawnym id. */
  isInvalidId: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Komunikat zamiast szczegółów lub formularza edycji: nie znaleziono, błąd, ładowanie. */
export function ProjectDetailState({ isInvalidId, error, onRetry }: ProjectDetailStateProps) {
  if (isInvalidId || (isApiError(error) && error.isNotFound)) {
    return (
      <StateMessage
        variant="empty"
        title="Nie znaleziono projektu"
        description="Projekt o podanym identyfikatorze nie istnieje lub został usunięty."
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
  return <StateMessage variant="loading" title="Ładowanie projektu…" />;
}
