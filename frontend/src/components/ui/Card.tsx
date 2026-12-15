import type { HTMLAttributes } from 'react';
import { cx } from '@/utils/cx';
import styles from './Card.module.scss';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Karta rozciąga się na dostępną wysokość obszaru roboczego (jak lista klientów w Figmie). */
  grow?: boolean;
}

/** Biała powierzchnia z zaokrągleniem - podstawowy kontener treści modułów. */
export function Card({ grow = false, className, children, ...rest }: CardProps) {
  return (
    <section className={cx(styles.card, grow && styles.grow, className)} {...rest}>
      {children}
    </section>
  );
}
