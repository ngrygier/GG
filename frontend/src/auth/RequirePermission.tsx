import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';
import { hasPermission, type PermissionName } from './permissions';
import { useAuth } from './useAuth';

interface RequirePermissionProps {
  permission: PermissionName;
  children: ReactNode;
}

/**
 * Ukrywa widok przed użytkownikiem bez uprawnienia z tokenu. To tylko wygoda interfejsu -
 * dostęp do danych i tak sprawdza backend (`@PreAuthorize`), który odpowiada 403.
 */
export function RequirePermission({ permission, children }: RequirePermissionProps) {
  const { session } = useAuth();

  if (!hasPermission(session, permission)) {
    return (
      <Card>
        <StateMessage
          variant="error"
          title="Brak dostępu"
          description="Twoje konto nie ma uprawnień do tego modułu. Skontaktuj się z administratorem."
        />
      </Card>
    );
  }
  return children;
}
