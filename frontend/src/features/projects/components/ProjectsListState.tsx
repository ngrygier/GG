import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ProjectsListStateProps {
  isPending: boolean;
  error: unknown;
  /** Wybrano status, wyszukiwanie albo filtr z panelu. */
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

/** Zawartość tabeli zamiast wierszy: błąd, ładowanie, brak wyników filtrów albo brak projektów. */
export function ProjectsListState({
  isPending,
  error,
  hasFilters,
  onRetry,
  onClearFilters,
}: ProjectsListStateProps) {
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
    return <StateMessage variant="loading" title="Ładowanie projektów…" />;
  }
  if (hasFilters) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description="Żaden projekt nie pasuje do wybranych kryteriów."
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
      title="Brak projektów"
      description="Projekty będą powstawać z podpisanych umów."
    />
  );
}
