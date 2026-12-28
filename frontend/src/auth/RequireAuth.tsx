import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { changePasswordPath, loginPath, paths } from '@/app/paths';
import { useAuth } from './useAuth';

interface RequireAuthProps {
  children: ReactNode;
}

/**
 * Trasy tylko dla zalogowanych. Niezalogowany użytkownik trafia na /login z adresem powrotu.
 * Konto z hasłem tymczasowym trafia na obowiązkową zmianę hasła z każdej innej trasy (backend i tak odrzuca
 * wtedy każde żądanie poza `POST /auth/change-password`).
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const { session } = useAuth();
  const location = useLocation();
  const returnTo = location.pathname + location.search;

  if (!session) {
    return <Navigate to={loginPath(returnTo)} replace />;
  }
  if (session.passwordChangeRequired && location.pathname !== paths.changePassword) {
    return <Navigate to={changePasswordPath(returnTo)} replace />;
  }
  return children;
}
