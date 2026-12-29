import { cx } from '@/utils/cx';
import styles from './StatusBadge.module.scss';

export type StatusTone = 'success' | 'warning' | 'info' | 'neutral' | 'danger';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  className?: string;
}

/** Status z kolorową kropką, np. "Aktywny" / "Nieaktywny". Kolor nie jest jedynym nośnikiem informacji - jest etykieta. */
export function StatusBadge({ tone, label, className }: StatusBadgeProps) {
  return (
    <span className={cx(styles.badge, className)}>
      <span className={cx(styles.dot, styles[tone])} aria-hidden="true" />
      {label}
    </span>
  );
}
