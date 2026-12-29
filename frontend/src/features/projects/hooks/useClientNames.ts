import { useCallback, useMemo } from 'react';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { toClientOptions } from '../format';
import { useClientDirectory } from './useProjectRelations';

/**
 * Nazwy klientów do listy projektów i opcje filtra klienta - z jednego słownika klientów (`CLIENT_READ`).
 * Bez uprawnienia nazw nie da się pobrać, więc pokazujemy numer klienta, a filtr klienta jest ukryty.
 */
export function useClientNames() {
  const { session } = useAuth();
  const canRead = hasPermission(session, Permissions.CLIENT_READ);
  const directory = useClientDirectory(canRead);
  const clients = directory.data;

  const names = useMemo(
    () => new Map((clients ?? []).map((client) => [client.id, client.displayName])),
    [clients],
  );
  const options = useMemo(() => (clients ? toClientOptions(clients) : []), [clients]);
  const isLoading = canRead && directory.isPending;

  const getClientName = useCallback(
    (clientId: number) => names.get(clientId) ?? (isLoading ? 'Ładowanie…' : `Klient #${clientId}`),
    [names, isLoading],
  );

  return { canRead, getClientName, clientOptions: canRead ? options : null };
}
