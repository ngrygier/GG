import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import styles from './AppLayout.module.scss';

/**
 * Wspólny layout CRM: sidebar (na desktopie zawsze widoczny, na mniejszych ekranach wysuwany),
 * górny pasek i obszar roboczy, w którym renderują się moduły (Outlet).
 */
export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className={styles.layout}>
      <Sidebar open={sidebarOpen} onNavigate={closeSidebar} />
      {sidebarOpen && <div className={styles.backdrop} aria-hidden="true" onClick={closeSidebar} />}

      <div className={styles.main}>
        <Topbar sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((open) => !open)} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
