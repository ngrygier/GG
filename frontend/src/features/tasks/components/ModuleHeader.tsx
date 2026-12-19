import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { paths } from '@/app/paths';
import { cx } from '@/utils/cx';
import styles from './ModuleHeader.module.scss';

const TABS = [
  { to: paths.tasks, label: 'Zadania' },
  { to: paths.announcements, label: 'Ogłoszenia' },
];

/** Zakładki modułu i główna akcja widoku. Zakładki to linki - każda ma własny adres. */
export function ModuleHeader({ action }: { action: ReactNode }) {
  return (
    <div className={styles.header}>
      <nav className={styles.tabs} aria-label="Zadania i ogłoszenia">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end
            className={({ isActive }) => cx(styles.tab, isActive && styles.active)}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      {action}
    </div>
  );
}
