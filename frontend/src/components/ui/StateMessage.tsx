import type { ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cx } from '@/utils/cx';
import styles from './StateMessage.module.scss';

type StateMessageVariant = 'loading' | 'empty' | 'error';

interface StateMessageProps {
  variant: StateMessageVariant;
  title: string;
  description?: string;
  /** Np. przycisk "Spróbuj ponownie" albo "Wyczyść filtry". */
  action?: ReactNode;
  className?: string;
}

/** Wspólny komunikat stanu widoku: ładowanie, pusta lista, błąd. */
export function StateMessage({
  variant,
  title,
  description,
  action,
  className,
}: StateMessageProps) {
  return (
    <div
      className={cx(styles.state, variant === 'error' && styles.error, className)}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      {variant === 'loading' && (
        <LoaderCircle className={styles.spinner} size={20} aria-hidden="true" />
      )}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
