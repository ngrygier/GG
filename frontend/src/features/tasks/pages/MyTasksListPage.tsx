import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { myTaskPath, paths } from '@/app/paths';
import { PageActions } from '@/components/layout/PageActions';
import { Button } from '@/components/ui/Button';
import { TaskListCard } from '../components/TaskListCard';
import { parseMyTaskFilters } from '../filters';
import type { ListNavigationState } from '../navigation';

/**
 * "Moje zadania" (`GET /api/tasks/my`) - zadania przypisane do zalogowanego pracownika, także te dodane przez
 * niego samego. Trasa wymaga `TASK_CREATE_OWN` (OWNER i OFFICE_WORKER).
 */
export function MyTasksListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationState: ListNavigationState = { from: location.pathname + location.search };

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus size={14} strokeWidth={2.25} />}
          onClick={() => navigate(paths.myTaskNew, { state: navigationState })}
        >
          Dodaj zadanie
        </Button>
      </PageActions>

      <TaskListCard
        scope="my"
        parseFilters={parseMyTaskFilters}
        emptyDescription="Nie masz przypisanych żadnych zadań."
        detailsPath={myTaskPath}
      />
    </>
  );
}
