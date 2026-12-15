import { StateMessage } from '@/components/ui/StateMessage';

/** Wspólny komunikat dla nieistniejącego klienta (404 albo niepoprawny identyfikator w adresie). */
export function ClientNotFound() {
  return (
    <StateMessage
      variant="empty"
      title="Nie znaleziono klienta"
      description="Klient o podanym identyfikatorze nie istnieje lub został usunięty."
    />
  );
}
