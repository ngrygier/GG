import { ClipboardList } from 'lucide-react';
import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { formatDate } from '@/utils/format';
import { useEmployeeTasks } from '../hooks/useEmployeeTasks';
import type { EmployeeTask } from '../types';
import styles from './EmployeeTasksSection.module.scss';

function describeTask({ deadline, project }: EmployeeTask): string {
  const term = deadline ? `termin: ${formatDate(deadline)}` : 'bez terminu';
  return project ? `${project.name} · ${term}` : term;
}

/**
 * Zadania, wśród których przypisanych jest pracownik (filtr `employeeId` backendu): liczby i najbliższe
 * niezakończone. Wymaga `TASK_VIEW_ALL`.
 */
export function EmployeeTasksSection({ employeeId }: { employeeId: number }) {
  const { data, error, refetch } = useEmployeeTasks(employeeId);

  let content;
  if (data) {
    const { summary, openTasks } = data;
    const hiddenCount = summary.todo + summary.inProgress - openTasks.length;
    content =
      summary.total === 0 ? (
        <p className={styles.summary}>Pracownik nie ma przypisanych zadań.</p>
      ) : (
        <>
          <p className={styles.summary}>
            Do zrobienia: {summary.todo} · W trakcie: {summary.inProgress} · Zakończone:{' '}
            {summary.done}
          </p>
          {openTasks.length > 0 && (
            <ul className={styles.list}>
              {openTasks.map((task) => (
                <li key={task.id} className={styles.task}>
                  <span className={styles.name}>{task.name}</span>
                  <span className={styles.meta}>{describeTask(task)}</span>
                </li>
              ))}
            </ul>
          )}
          {hiddenCount > 0 && (
            <p className={styles.more}>Pozostałe niezakończone zadania: {hiddenCount}</p>
          )}
        </>
      );
  } else if (error) {
    content = (
      <StateMessage
        variant="error"
        title={getErrorMessage(error)}
        action={
          <Button variant="ghost" onClick={() => void refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else {
    content = <StateMessage variant="loading" title="Ładowanie zadań…" />;
  }

  return (
    <SectionCard title="Zadania" icon={ClipboardList}>
      {content}
    </SectionCard>
  );
}
