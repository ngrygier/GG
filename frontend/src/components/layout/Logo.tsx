import logoUrl from '@/assets/logo-grygier-granit.png';
import styles from './Logo.module.scss';

/**
 * Logo Grygier Granit (białe z złotym akcentem, przezroczyste tło) - do użycia na ciemnym tle
 * (sidebar, nagłówek strony logowania).
 */
export function Logo() {
  return (
    <img
      src={logoUrl}
      alt="Grygier Granit - Kamieniarstwo 1976"
      className={styles.logo}
      width={959}
      height={366}
    />
  );
}
