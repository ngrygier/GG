import { NavLink } from 'react-router';
import { paths } from '@/app/paths';
import { useAuth } from '@/auth/useAuth';
import { cx } from '@/utils/cx';
import { Logo } from './Logo';
import { canAccessNavItem, FOOTER_NAV, MAIN_NAV, type NavItem } from './navigation';
import styles from './Sidebar.module.scss';

interface SidebarProps {
  /** Widoczność na małych ekranach (na desktopie sidebar jest zawsze widoczny). */
  open: boolean;
  onNavigate: () => void;
}

function SidebarLink({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      // Strona główna aktywna tylko dla "/", pozostałe moduły także dla podstron (np. /clients/5).
      end={item.to === paths.home}
      className={({ isActive }) => cx(styles.link, isActive && styles.linkActive)}
      onClick={onNavigate}
    >
      <Icon className={styles.icon} size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  );
}

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const { session } = useAuth();
  // Liczone przy każdym renderze z bieżącej sesji - nowy token lub inne konto od razu zmienia menu.
  const mainNav = MAIN_NAV.filter((item) => canAccessNavItem(session, item));
  const footerNav = FOOTER_NAV.filter((item) => canAccessNavItem(session, item));

  return (
    <aside id="app-sidebar" className={cx(styles.sidebar, open && styles.open)}>
      <div className={styles.brand}>
        <Logo />
      </div>

      <nav className={styles.nav} aria-label="Menu główne">
        {mainNav.length > 0 && (
          <>
            <p className={styles.sectionLabel}>Menu</p>
            <ul className={styles.list}>
              {mainNav.map((item) => (
                <li key={item.to}>
                  <SidebarLink item={item} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>

      {footerNav.length > 0 && (
        <nav className={styles.footer} aria-label="Ustawienia">
          <ul className={styles.list}>
            {footerNav.map((item) => (
              <li key={item.to}>
                <SidebarLink item={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </nav>
      )}
    </aside>
  );
}
