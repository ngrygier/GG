import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface EmployeeQueryStateProps {
  /** `false` dla adresu z niepoprawnym identyfikatorem. */
  validId: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Stan profilu i edycji, gdy nie ma danych pracownika: brak osoby, błąd albo ładowanie. */
export function EmployeeQueryState({ validId, error, onRetry }: EmployeeQueryStateProps) {
  if (!validId || (isApiError(error) && error.isNotFound)) {
    return (
      <StateMessage
        variant="empty"
        title="Nie znaleziono pracownika"
        description="Pracownik o podanym identyfikatorze nie istnieje lub został usunięty."
      />
    );
  }
  if (error) {
    return (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        action={
          <Button variant="ghost" onClick={onRetry}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  }
  return <StateMessage variant="loading" title="Ładowanie danych pracownika…" />;
}
