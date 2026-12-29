import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/ApiError';
import { setUnauthorizedHandler } from '@/api/httpClient';
import { changePassword as changePasswordRequest, login as loginRequest } from './authApi';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { decodeAccessToken, isExpired } from './jwt';
import { requiresPasswordChange } from './permissions';
import { clearSession, getAccessToken, getStoredUsername, saveSession } from './tokenStorage';
import type {
  AccessTokenClaims,
  AuthSession,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  LogoutReason,
} from './types';

/** Maksymalne opóźnienie setTimeout (~24,8 dnia) - dłuższe wartości przeglądarka wykonałaby natychmiast. */
const MAX_TIMEOUT_MS = 2_147_483_647;

function createSession(
  accessToken: string,
  claims: AccessTokenClaims,
  username: string,
): AuthSession {
  return { accessToken, claims, username, passwordChangeRequired: requiresPasswordChange(claims) };
}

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
  return createSession(accessToken, claims, getStoredUsername() ?? '');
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
    setSession(createSession(response.accessToken, claims, username));
  }, []);

  const changePassword = useCallback(
    async (request: ChangePasswordRequest) => {
      if (!session) {
        throw new Error('Cannot change the password without an active session');
      }
      let response: LoginResponse;
      try {
        response = await changePasswordRequest(session.accessToken, request);
      } catch (error) {
        // 401 = token odrzucony (np. wygasł) - jak dla /api/** kończymy sesję.
        if (isApiError(error) && error.isUnauthorized) {
          logout('expired');
        }
        throw error;
      }
      const claims = decodeAccessToken(response.accessToken);
      if (!claims) {
        throw new Error('The server returned an access token that cannot be read');
      }
      // Nowy token zastępuje poprzedni w tej samej sesji - bez ponownego logowania.
      saveSession(response.accessToken, session.username);
      setSession(createSession(response.accessToken, claims, session.username));
    },
    [session, logout],
  );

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
    () => ({ session, lastLogoutReason, login, logout, changePassword }),
    [session, lastLogoutReason, login, logout, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
