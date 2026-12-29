import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { StateMessage } from '@/components/ui/StateMessage';

interface ContractsListStateProps {
  isPending: boolean;
  error: unknown;
  /** Wybrano filtr statusu. */
  hasFilter: boolean;
  onRetry: () => void;
  onClearFilter: () => void;
}

/** Zawartość tabeli zamiast wierszy: błąd, ładowanie, brak umów o wybranym statusie albo brak umów. */
export function ContractsListState({
  isPending,
  error,
  hasFilter,
  onRetry,
  onClearFilter,
}: ContractsListStateProps) {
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
    return <StateMessage variant="loading" title="Ładowanie umów…" />;
  }
  if (hasFilter) {
    return (
      <StateMessage
        variant="empty"
        title="Brak wyników"
        description="Żadna umowa nie ma wybranego statusu."
        action={
          <Button variant="ghost" onClick={onClearFilter}>
            Pokaż wszystkie
          </Button>
        }
      />
    );
  }
  return (
    <StateMessage
      variant="empty"
      title="Brak umów"
      description="Umowy tworzy się z zaakceptowanych ofert w module Oferty."
    />
  );
}
