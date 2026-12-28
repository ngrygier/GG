import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { ModuleHeader } from '../components/ModuleHeader';
import { TaskListCard } from '../components/TaskListCard';
import { parseMyTaskFilters, parseTaskFilters } from '../filters';
import { useTaskScope } from '../hooks/useTaskScope';
import type { ListNavigationState } from '../navigation';

/** Zakładka "Zadania": właściciel widzi wszystkie zadania, pozostali tylko przypisane do siebie. */
export function TasksListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const scope = useTaskScope();
  const canCreate = hasPermission(session, Permissions.TASK_CREATE);
  const navigationState: ListNavigationState = { from: location.pathname + location.search };

  return (
    <>
      <ModuleHeader
        action={
          <Button
            icon={<Plus size={14} strokeWidth={2.25} />}
            disabled={!canCreate}
            title={canCreate ? undefined : 'Brak uprawnień do dodawania zadań'}
            onClick={() => navigate(paths.taskNew, { state: navigationState })}
          >
            Dodaj zadanie
          </Button>
        }
      />

      <TaskListCard
        scope={scope}
        parseFilters={scope === 'all' ? parseTaskFilters : parseMyTaskFilters}
        emptyDescription={
          scope === 'all'
            ? 'W systemie nie ma jeszcze żadnych zadań.'
            : 'Nie masz przypisanych żadnych zadań.'
        }
      />
    </>
  );
}
