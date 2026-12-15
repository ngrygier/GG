import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { loginPath } from '@/app/paths';
import { useAuth } from './useAuth';

interface RequireAuthProps {
  children: ReactNode;
}

/** Trasy tylko dla zalogowanych. Niezalogowany użytkownik trafia na /login z adresem powrotu. */
export function RequireAuth({ children }: RequireAuthProps) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  }
  return children;
}
