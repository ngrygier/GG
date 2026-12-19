import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import type { TaskScope } from '../types';

/** Właściciel widzi wszystkie zadania, pozostali tylko przypisane do siebie. */
export function useTaskScope(): TaskScope {
  const { session } = useAuth();
  return hasPermission(session, Permissions.TASK_VIEW_ALL) ? 'all' : 'my';
}
