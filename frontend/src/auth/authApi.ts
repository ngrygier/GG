import { http } from '@/api/httpClient';
import type { LoginRequest, LoginResponse } from './types';

/**
 * `POST /auth/login` (`AuthController.login`). Endpoint publiczny - klient HTTP nie dołącza do niego tokenu.
 * Błędne dane logowania lub nieaktywne konto: 401 (zwykle bez body).
 */
export function login(credentials: LoginRequest): Promise<LoginResponse> {
  return http.post<LoginResponse>('/auth/login', credentials);
}
