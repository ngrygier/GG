import { Navigate, useSearchParams } from 'react-router';
import { LogOut } from 'lucide-react';
import { getSafeRedirect } from '@/app/paths';
import { useAuth } from '@/auth/useAuth';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/useToast';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import styles from './ChangePasswordPage.module.scss';

/**
 * Obowiązkowa zmiana hasła tymczasowego przy pierwszym logowaniu (albo po resecie przez administratora).
 * Dopóki token ma `PASSWORD_CHANGE_REQUIRED`, `RequireAuth` kieruje tu z każdej trasy, a backend odrzuca
 * każde inne żądanie (403). Po zmianie sesja dostaje pełny token i użytkownik przechodzi dalej bez ponownego logowania.
 */
export function ChangePasswordPage() {
  const { session, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const showToast = useToast();

  // Trasa jest w RequireAuth, więc sesja istnieje; konto bez wymogu zmiany nie ma tu czego szukać.
  if (session && !session.passwordChangeRequired) {
    return <Navigate to={getSafeRedirect(searchParams)} replace />;
  }

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <Logo />
        </div>
        <h1 className={styles.title}>Ustaw własne hasło</h1>
        <p className={styles.description}>
          Logujesz się hasłem tymczasowym. Aby korzystać z CRM, ustaw teraz własne hasło.
        </p>

        <ChangePasswordForm
          currentPasswordLabel="Hasło tymczasowe"
          submitLabel="Ustaw hasło"
          stacked
          onSuccess={() => showToast('Hasło zostało zmienione.')}
        />

        <div className={styles.footer}>
          <Button variant="ghost" icon={<LogOut size={14} />} onClick={() => logout('manual')}>
            Wyloguj
          </Button>
        </div>
      </div>
    </main>
  );
}
