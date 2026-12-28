import { http } from '@/api/httpClient';
import type { ChangePasswordRequest, LoginRequest, LoginResponse } from './types';

/**
 * `POST /auth/login` (`AuthController.login`). Endpoint publiczny - klient HTTP nie dołącza do niego tokenu.
 * Błędne dane logowania lub nieaktywne konto: 401 (zwykle bez body).
 */
export function login(credentials: LoginRequest): Promise<LoginResponse> {
  return http.post<LoginResponse>('/auth/login', credentials);
}

/**
 * `POST /auth/change-password` (`AuthController.changePassword`) - zmiana hasła zalogowanego użytkownika.
 * Jedyny endpoint dostępny z tokenem konta z hasłem tymczasowym. Zwraca nowy token z pełnymi uprawnieniami.
 *
 * Klient HTTP nie dołącza tokenu do `/auth/**`, a ten endpoint go wymaga - dlatego nagłówek jest podawany jawnie.
 * 400: walidacja nowego hasła (`errors.newPassword`) albo błędne obecne hasło / nowe takie samo jak obecne
 * (`detail`); 401: token wygasł.
 */
export function changePassword(
  accessToken: string,
  request: ChangePasswordRequest,
): Promise<LoginResponse> {
  return http.post<LoginResponse>('/auth/change-password', request, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}
