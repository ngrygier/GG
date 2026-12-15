import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import styles from './BackLink.module.scss';

interface BackLinkProps {
  to: string;
  /** Stan nawigacji przekazywany dalej (np. adres listy z filtrami). */
  state?: unknown;
  children: ReactNode;
}

export function BackLink({ to, state, children }: BackLinkProps) {
  return (
    <Link to={to} state={state} className={styles.link}>
      <ArrowLeft size={14} aria-hidden="true" />
      {children}
    </Link>
  );
}
