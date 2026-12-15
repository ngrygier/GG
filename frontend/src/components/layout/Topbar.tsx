import { Bell, Menu } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { UserMenu } from './UserMenu';
import styles from './Topbar.module.scss';

interface TopbarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function Topbar({ sidebarOpen, onToggleSidebar }: TopbarProps) {
  return (
    <header className={styles.topbar}>
      <IconButton
        label={sidebarOpen ? 'Zamknij menu' : 'Otwórz menu'}
        className={styles.menuButton}
        aria-expanded={sidebarOpen}
        aria-controls="app-sidebar"
        onClick={onToggleSidebar}
      >
        <Menu size={20} aria-hidden="true" />
      </IconButton>

      <div className={styles.actions}>
        {/* Powiadomienia jak w Figmie - backend nie ma jeszcze modułu powiadomień, więc przycisk nic nie robi. */}
        <IconButton label="Powiadomienia (wkrótce)" aria-disabled="true">
          <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        </IconButton>
        <UserMenu />
      </div>
    </header>
  );
}
