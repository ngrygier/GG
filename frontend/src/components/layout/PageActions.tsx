import type { ReactNode } from 'react';
import styles from './PageActions.module.scss';

/** Pasek akcji nad kartą modułu, wyrównany do prawej (np. "+ Utwórz", "Edytuj klienta"). */
export function PageActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
