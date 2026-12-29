import { CalendarClock } from 'lucide-react';
import { cx } from '@/utils/cx';
import { formatDate } from '@/utils/format';
import { daysUntil } from '../format';
import type { Project } from '../types';
import styles from './DeadlineInfo.module.scss';

function describe(days: number): string {
  if (days === 0) {
    return 'dzisiaj';
  }
  if (days === 1) {
    return 'jutro';
  }
  if (days > 1) {
    return `za ${days} dni`;
  }
  return days === -1 ? 'minął wczoraj' : `minął ${-days} dni temu`;
}

/** Termin realizacji w nagłówku projektu; przekroczony termin niezakończonego projektu jest wyróżniony. */
export function DeadlineInfo({ project }: { project: Project }) {
  if (!project.endDate) {
    return (
      <span className={styles.deadline}>
        <CalendarClock size={14} aria-hidden="true" />
        Bez terminu realizacji
      </span>
    );
  }
  const completed = project.status === 'COMPLETED';
  const days = daysUntil(project.endDate);
  const overdue = !completed && days < 0;

  return (
    <span className={cx(styles.deadline, overdue && styles.overdue)}>
      <CalendarClock size={14} aria-hidden="true" />
      Termin realizacji: {formatDate(project.endDate)}
      {!completed && <span className={styles.relative}>({describe(days)})</span>}
    </span>
  );
}
