import { createContext } from 'react';
import type { AuthSession, ChangePasswordRequest, LoginRequest, LogoutReason } from './types';

export interface AuthContextValue {
  session: AuthSession | null;
  /** Powód ostatniego wylogowania - np. komunikat "Sesja wygasła" na stronie logowania. */
  lastLogoutReason: LogoutReason | null;
  /** Rzuca `ApiError` (np. 401 dla błędnych danych) - obsługuje to formularz logowania. */
  login: (credentials: LoginRequest) => Promise<void>;
  logout: (reason?: LogoutReason) => void;
  /**
   * Zmiana hasła zalogowanego użytkownika. Po sukcesie sesja dostaje nowy token z pełnymi uprawnieniami
   * (bez ponownego logowania). Rzuca `ApiError` (400 - błędne obecne hasło lub walidacja); 401 kończy sesję.
   */
  changePassword: (request: ChangePasswordRequest) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
