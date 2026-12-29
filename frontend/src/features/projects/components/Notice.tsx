import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import styles from './Notice.module.scss';

/** Informacja bez akcji (np. brak oferty, brak uprawnień, funkcja niedostępna w systemie). */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className={styles.notice}>
      <Info size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
