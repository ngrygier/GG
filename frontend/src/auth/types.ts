/** Body `POST /auth/login` - odpowiednik `pl.gg.crm.security.authority.dto.LoginRequest`. */
export interface LoginRequest {
  username: string;
  password: string;
}

/**
 * Odpowiedź `POST /auth/login` i `POST /auth/change-password` - odpowiednik `LoginResponse`.
 * `refreshToken` jest obecnie zawsze `null` (backend nie ma jeszcze odświeżania tokenu).
 */
export interface LoginResponse {
  accessToken: string;
  refreshToken: string | null;
  tokenType: string;
  /**
   * `true` dla konta z hasłem tymczasowym: token pozwala wtedy wyłącznie na `POST /auth/change-password`
   * (każde inne żądanie backend odrzuca z 403).
   */
  passwordChangeRequired: boolean;
}

/** Body `POST /auth/change-password` - odpowiednik `ChangePasswordRequest`. */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * Claims access tokenu używane przez frontend (kontrakt: `JwtProperties`, `AuthService.generateAccessToken`).
 * Payload JWT jest jawny - frontend tylko go odczytuje, podpis weryfikuje backend przy każdym żądaniu.
 */
export interface AccessTokenClaims {
  /** Identyfikator konta (obecnie `users.user_id`). */
  subject: string;
  /** Wygaśnięcie tokenu, w milisekundach (epoch). */
  expiresAt: number;
  roles: readonly string[];
  permissions: readonly string[];
}

export interface AuthSession {
  accessToken: string;
  claims: AccessTokenClaims;
  /** Login podany przy logowaniu - backend nie udostępnia imienia i nazwiska zalogowanej osoby. */
  username: string;
  /**
   * Konto z hasłem tymczasowym - do czasu zmiany hasła dostępny jest wyłącznie widok zmiany hasła.
   * Wyliczane z claims tokenu, więc stan przetrwa odświeżenie strony.
   */
  passwordChangeRequired: boolean;
}

export type LogoutReason = 'manual' | 'expired';
