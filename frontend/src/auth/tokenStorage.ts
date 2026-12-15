/**
 * Przechowywanie sesji (access token + login) - jedyne miejsce w aplikacji, które wie, GDZIE sesja leży.
 *
 * sessionStorage: sesja przeżywa odświeżenie strony, ale znika po zamknięciu karty. Hasło NIGDY nie jest zapisywane.
 * Backend nie ma jeszcze refresh tokenu; gdy się pojawi (cookie HttpOnly na /auth/**), token będzie trzymany
 * tylko w pamięci i odnawiany po starcie aplikacji - zmiana dotknie wyłącznie tego pliku.
 *
 * Dostęp do sessionStorage może rzucić wyjątek (tryb prywatny, zablokowane dane witryny), dlatego każde
 * wywołanie jest w try/catch, a wartości są dodatkowo trzymane w pamięci.
 */
const TOKEN_KEY = 'gg-crm.accessToken';
const USERNAME_KEY = 'gg-crm.username';

let inMemoryToken: string | null = null;
let inMemoryUsername: string | null = null;

function readItem(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Brak dostępu do storage - wartość zostaje tylko w pamięci.
  }
}

function removeItem(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Brak dostępu do storage - nie ma czego czyścić.
  }
}

/** Token dla klienta HTTP (`Authorization: Bearer`). */
export function getAccessToken(): string | null {
  inMemoryToken ??= readItem(TOKEN_KEY);
  return inMemoryToken;
}

export function getStoredUsername(): string | null {
  inMemoryUsername ??= readItem(USERNAME_KEY);
  return inMemoryUsername;
}

export function saveSession(accessToken: string, username: string): void {
  inMemoryToken = accessToken;
  inMemoryUsername = username;
  writeItem(TOKEN_KEY, accessToken);
  writeItem(USERNAME_KEY, username);
}

export function clearSession(): void {
  inMemoryToken = null;
  inMemoryUsername = null;
  removeItem(TOKEN_KEY);
  removeItem(USERNAME_KEY);
}
