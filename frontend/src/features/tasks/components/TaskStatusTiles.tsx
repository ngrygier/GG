import { cx } from '@/utils/cx';
import { EMPTY_VALUE } from '../dateTime';
import { TASK_STATUS_LABELS } from '../format';
import type { TaskStatus, TaskSummary } from '../types';
import styles from './TaskStatusTiles.module.scss';

const TILES: readonly { status?: TaskStatus; label: string; count: keyof TaskSummary }[] = [
  { label: 'Wszystkie', count: 'total' },
  { status: 'TO_DO', label: TASK_STATUS_LABELS.TO_DO, count: 'todo' },
  { status: 'IN_PROGRESS', label: TASK_STATUS_LABELS.IN_PROGRESS, count: 'inProgress' },
  { status: 'DONE', label: TASK_STATUS_LABELS.DONE, count: 'done' },
];

interface TaskStatusTilesProps {
  /** Brak przed wczytaniem i po błędzie - kafelki nadal filtrują, tylko bez liczb. */
  summary: TaskSummary | undefined;
  value: TaskStatus | undefined;
  onChange: (status: TaskStatus | undefined) => void;
}

/** Liczba zadań w każdym statusie; kliknięcie kafelka filtruje listę po tym statusie. */
export function TaskStatusTiles({ summary, value, onChange }: TaskStatusTilesProps) {
  return (
    <div className={styles.tiles} role="group" aria-label="Filtr statusu zadań">
      {TILES.map((tile) => {
        const selected = tile.status === value;
        return (
          <button
            key={tile.label}
            type="button"
            aria-pressed={selected}
            className={cx(styles.tile, selected && styles.selected)}
            onClick={() => onChange(tile.status)}
          >
            <span className={styles.label}>{tile.label}</span>
            <span className={styles.count}>{summary ? summary[tile.count] : EMPTY_VALUE}</span>
          </button>
        );
      })}
    </div>
  );
}
