import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '@/api/httpClient';
import { login as loginRequest } from './authApi';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { decodeAccessToken, isExpired } from './jwt';
import { clearSession, getAccessToken, getStoredUsername, saveSession } from './tokenStorage';
import type { AuthSession, LoginRequest, LogoutReason } from './types';

/** Maksymalne opóźnienie setTimeout (~24,8 dnia) - dłuższe wartości przeglądarka wykonałaby natychmiast. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/** Przywraca sesję po odświeżeniu strony; token niepoprawny lub wygasły jest od razu usuwany. */
function restoreSession(): AuthSession | null {
  const accessToken = getAccessToken();
  if (!accessToken) {
    return null;
  }
  const claims = decodeAccessToken(accessToken);
  if (!claims || isExpired(claims)) {
    clearSession();
    return null;
  }
  return { accessToken, claims, username: getStoredUsername() ?? '' };
}

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Sesja użytkownika oparta na access tokenie z `POST /auth/login`. Nie tworzy własnych mechanizmów bezpieczeństwa:
 * autoryzację wykonuje backend, a frontend tylko przechowuje token, wysyła go w nagłówku i reaguje na 401 / wygaśnięcie.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<AuthSession | null>(restoreSession);
  const [lastLogoutReason, setLastLogoutReason] = useState<LogoutReason | null>(null);

  const logout = useCallback(
    (reason: LogoutReason = 'manual') => {
      clearSession();
      // Dane poprzedniego użytkownika nie mogą zostać w cache.
      queryClient.clear();
      setLastLogoutReason(reason);
      setSession(null);
    },
    [queryClient],
  );

  const login = useCallback(async ({ username, password }: LoginRequest) => {
    const response = await loginRequest({ username, password });
    const claims = decodeAccessToken(response.accessToken);
    if (!claims) {
      throw new Error('The server returned an access token that cannot be read');
    }
    saveSession(response.accessToken, username);
    setLastLogoutReason(null);
    setSession({ accessToken: response.accessToken, claims, username });
  }, []);

  // 401 z /api/** = token odrzucony przez backend (wygasły, unieważniony) -> koniec sesji.
  useEffect(() => {
    setUnauthorizedHandler(() => logout('expired'));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Wylogowanie dokładnie w chwili wygaśnięcia tokenu (backend nie odświeża tokenów).
  useEffect(() => {
    if (!session) {
      return undefined;
    }
    const remainingMs = Math.min(session.claims.expiresAt - Date.now(), MAX_TIMEOUT_MS);
    const timeoutId = window.setTimeout(() => logout('expired'), Math.max(remainingMs, 0));
    return () => window.clearTimeout(timeoutId);
  }, [session, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, lastLogoutReason, login, logout }),
    [session, lastLogoutReason, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
