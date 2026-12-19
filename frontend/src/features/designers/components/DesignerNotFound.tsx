import { StateMessage } from '@/components/ui/StateMessage';

/** Wspólny komunikat dla nieistniejącego projektanta (404 albo niepoprawny identyfikator w adresie). */
export function DesignerNotFound() {
  return (
    <StateMessage
      variant="empty"
      title="Nie znaleziono projektanta"
      description="Projektant o podanym identyfikatorze nie istnieje lub został usunięty."
    />
  );
}
