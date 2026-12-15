import { createContext } from 'react';
import type { AuthSession, LoginRequest, LogoutReason } from './types';

export interface AuthContextValue {
  session: AuthSession | null;
  /** Powód ostatniego wylogowania - np. komunikat "Sesja wygasła" na stronie logowania. */
  lastLogoutReason: LogoutReason | null;
  /** Rzuca `ApiError` (np. 401 dla błędnych danych) - obsługuje to formularz logowania. */
  login: (credentials: LoginRequest) => Promise<void>;
  logout: (reason?: LogoutReason) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
