import type { AccessTokenClaims } from './types';

/** Nazwy claimów zgodne z `JwtProperties` backendu (`roles`, `permissions`, `sub`, `exp`). */
const ROLES_CLAIM = 'roles';
const PERMISSIONS_CLAIM = 'permissions';

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function readStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

/**
 * Odczytuje claims z payloadu JWT. NIE weryfikuje podpisu - robi to backend; frontend używa claims wyłącznie
 * do decyzji w interfejsie (wygaśnięcie sesji, ukrywanie widoków bez uprawnień).
 *
 * Zwraca `null` dla tokenu niepoprawnego lub bez `sub` / `exp` (fail-closed).
 */
export function decodeAccessToken(token: string): AccessTokenClaims | null {
  const payloadSegment = token.split('.')[1];
  if (!payloadSegment) {
    return null;
  }

  try {
    const payload: unknown = JSON.parse(decodeBase64Url(payloadSegment));
    if (typeof payload !== 'object' || payload === null) {
      return null;
    }
    const claims = payload as Record<string, unknown>;
    if (typeof claims.sub !== 'string' || typeof claims.exp !== 'number') {
      return null;
    }
    return {
      subject: claims.sub,
      expiresAt: claims.exp * 1000,
      roles: readStringList(claims[ROLES_CLAIM]),
      permissions: readStringList(claims[PERMISSIONS_CLAIM]),
    };
  } catch {
    return null;
  }
}

export function isExpired(claims: AccessTokenClaims, now: number = Date.now()): boolean {
  return claims.expiresAt <= now;
}
