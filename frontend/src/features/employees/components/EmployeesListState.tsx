import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface EmployeesListStateProps {
  isPending: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

/** Zawartość tabeli zamiast wierszy: błąd, ładowanie, brak wyników albo brak pracowników. */
export function EmployeesListState({
  isPending,
  error,
  hasFilters,
  onRetry,
  onClearFilters,
}: EmployeesListStateProps) {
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
  if (isPending) {
    return <StateMessage variant="loading" title="Ładowanie pracowników…" />;
  }
  if (hasFilters) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description="Żaden pracownik nie pasuje do wyszukiwania lub wybranego stanowiska."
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
      title="Brak pracowników"
      description="W systemie nie ma jeszcze żadnych pracowników."
    />
  );
}
