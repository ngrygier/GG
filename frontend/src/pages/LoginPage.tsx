import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { getSafeRedirect } from '@/app/paths';
import { useAuth } from '@/auth/useAuth';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import styles from './LoginPage.module.scss';

const INVALID_CREDENTIALS_MESSAGE = 'Nieprawidłowa nazwa użytkownika lub hasło.';
const SESSION_EXPIRED_MESSAGE = 'Sesja wygasła. Zaloguj się ponownie.';

function getLoginErrorMessage(error: unknown): string {
  // 401 z /auth/login = złe dane logowania albo nieaktywne konto (backend nie rozróżnia tych przypadków).
  if (isApiError(error) && error.isUnauthorized) {
    return INVALID_CREDENTIALS_MESSAGE;
  }
  return getErrorMessage(error);
}

/**
 * Tymczasowa strona logowania (docelowy wygląd powstanie później).
 * Backend uwierzytelnia po NAZWIE UŻYTKOWNIKA (`LoginRequest.username`), nie po adresie e-mail.
 */
export function LoginPage() {
  const { session, lastLogoutReason, login } = useAuth();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (session) {
    return <Navigate to={getSafeRedirect(searchParams)} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await login({ username: username.trim(), password });
      // Po ustawieniu sesji komponent przekieruje użytkownika (Navigate powyżej).
    } catch (error) {
      setErrorMessage(getLoginErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  const infoMessage =
    lastLogoutReason === 'expired' && !errorMessage ? SESSION_EXPIRED_MESSAGE : null;

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <Logo />
        </div>
        <h1 className={styles.title}>Zaloguj się do CRM</h1>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <TextField
            label="Nazwa użytkownika"
            name="username"
            autoComplete="username"
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={isSubmitting}
          />
          <TextField
            label="Hasło"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
          />

          {errorMessage && (
            <p className={styles.error} role="alert">
              {errorMessage}
            </p>
          )}
          {infoMessage && (
            <p className={styles.info} role="status">
              {infoMessage}
            </p>
          )}

          <Button
            type="submit"
            fullWidth
            disabled={isSubmitting || username.trim() === '' || password === ''}
          >
            {isSubmitting ? 'Logowanie…' : 'Zaloguj się'}
          </Button>
        </form>
      </div>
    </main>
  );
}
