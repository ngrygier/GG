import { useCallback, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { getRoleLabel } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { useClickOutside } from '@/hooks/useClickOutside';
import styles from './UserMenu.module.scss';

/**
 * Chip zalogowanego użytkownika z menu "Wyloguj".
 * Backend nie udostępnia imienia i nazwiska zalogowanej osoby (brak /auth/me, brak claimu z nazwą),
 * dlatego pokazujemy login podany przy logowaniu i rolę z tokenu.
 */
export function UserMenu() {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const close = useCallback(() => setOpen(false), []);

  useClickOutside(containerRef, close, open);

  if (!session) {
    return null;
  }

  const displayName = session.username || 'Użytkownik';
  const roleLabel = getRoleLabel(session.claims.roles);

  return (
    <div ref={containerRef} className={styles.container}>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={displayName} />
        <span className={styles.identity}>
          <span className={styles.name}>{displayName}</span>
          {roleLabel && <span className={styles.role}>{roleLabel}</span>}
        </span>
        <ChevronDown className={styles.chevron} size={14} aria-hidden="true" />
      </button>

      {open && (
        <div id={menuId} role="menu" className={styles.menu}>
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => logout('manual')}
          >
            <LogOut size={14} aria-hidden="true" />
            Wyloguj
          </button>
        </div>
      )}
    </div>
  );
}
