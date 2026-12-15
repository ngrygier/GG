# CRM Grygier Granit - frontend

React + TypeScript + Vite. Komunikuje się z backendem Spring Boot z tego repozytorium (`/api/**`, `/auth/**`).

## Wymagania

- Node.js `^20.19.0` lub `>=22.12.0` (wymaganie Vite)
- uruchomiony backend (domyślnie `http://localhost:8080`) - patrz README w katalogu głównym

## Pierwsze uruchomienie

```powershell
cd frontend
npm ci
npm run dev
```

Aplikacja działa pod `http://localhost:5173`. Port jest stały (`strictPort`), bo backend domyślnie
dopuszcza w CORS tylko ten origin.

Opcjonalnie: skopiuj `.env.example` do `.env`, jeżeli backend działa pod innym adresem (`BACKEND_URL`).
Plik `.env` nie trafia do repozytorium.

## Skrypty

| Skrypt                 | Opis                                                     |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | serwer deweloperski z proxy do backendu                  |
| `npm run build`        | sprawdzenie typów (`tsc -b`) i build produkcyjny `dist/` |
| `npm run preview`      | podgląd buildu (`http://localhost:4173`, też z proxy)    |
| `npm run typecheck`    | tylko sprawdzenie typów                                  |
| `npm run lint`         | ESLint                                                   |
| `npm run format`       | formatowanie Prettierem                                  |
| `npm run format:check` | sprawdzenie formatowania (np. w CI)                      |

## Komunikacja z backendem

- Proxy Vite przekazuje `/api/**` i `/auth/**` do `BACKEND_URL`. Przeglądarka widzi jeden origin, więc w trybie
  deweloperskim CORS nie bierze udziału. Trasy SPA nie mogą zaczynać się od `/api/` ani `/auth/`.
- `src/api/httpClient.ts` - jedyne miejsce wykonujące `fetch`:
  - `/api/**` z nagłówkiem `Authorization: Bearer <token>`,
  - `/auth/**` bez tokenu, z `credentials: 'include'` (pod przyszły refresh token w cookie),
  - błędy jako `ApiError` z `ProblemDetail` (RFC 9457), błędy pól w `error.fieldErrors`.
- `src/api/errorMessages.ts` - komunikaty dla użytkownika według statusu HTTP.
- React Query (`src/app/queryClient.ts`) nie ponawia błędów 4xx; ponawia błędy sieci i 5xx (maks. 2 razy).

## Logowanie i sesja

- `POST /auth/login` z `{ username, password }` - backend loguje po **nazwie użytkownika**, nie po e-mailu.
- Access token (JWT, ok. 45 min, bez odświeżania) i login są w `sessionStorage` (`src/auth/tokenStorage.ts`);
  hasło nigdy nie jest zapisywane.
- Trasy poza `/login` wymagają sesji (`RequireAuth`); moduły z uprawnieniem - `RequirePermission`
  (np. Klienci: `CLIENT_READ`). Prawdziwą kontrolę dostępu wykonuje backend.
- Wylogowanie: ręcznie z menu użytkownika, automatycznie w chwili wygaśnięcia tokenu albo po 401 z `/api/**`.

## Struktura

```
src/
  app/          start aplikacji: App, router, providerzy, React Query, ścieżki
  api/          klient HTTP, ProblemDetail, ApiError, wspólne typy (PageResponse)
  auth/         logowanie, sesja, token, ochrona tras, uprawnienia
  components/   komponenty współdzielone (layout/, ui/)
  features/     moduły domenowe - opis w features/README.md (np. features/clients)
  hooks/        hooki współdzielone (debounce, kliknięcie poza elementem)
  pages/        strony ogólne (logowanie, start, moduły w przygotowaniu, 404, błąd trasy)
  utils/        drobne funkcje pomocnicze
  styles/       SCSS: abstracts/ (tokeny, mixiny) i global.scss
```

## Style

- Style komponentu w pliku `Nazwa.module.scss` obok komponentu; klasy `kebab-case` są dostępne jako
  `styles.camelCase`.
- Tokeny i mixiny: `@use '@/styles/abstracts' as *;` na początku pliku SCSS.
- Kolory są zmiennymi CSS (`var(--color-primary)`) zdefiniowanymi w `styles/global.scss`.
