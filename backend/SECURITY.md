# Bezpieczeństwo – Spring Security w CRM

Dokument opisuje fundament bezpieczeństwa backendu: co jest gotowe, co jest tymczasowe i czego jeszcze potrzebujemy od pozostałych członków zespołu.

> Zasada nadrzędna: **fail-closed**. Każdy brak danych, brak konfiguracji albo niezaimplementowana integracja kończy się **odmową** dostępu, nigdy jego przyznaniem.

---

## 1. Stan: gotowe vs tymczasowe

| Element | Status | Gdzie |
|---|---|---|
| `SecurityFilterChain` (stateless, publiczne `/api/public/**` i `/auth/login`, reszta wymaga uwierzytelnienia, 401/403 w stylu Bearer) | ✅ gotowe | `config/SecurityConfig` |
| `PasswordEncoder` (BCrypt) | ✅ gotowe | `config/SecurityConfig` |
| `@EnableMethodSecurity` (`@PreAuthorize`) | ✅ gotowe | `config/SecurityConfig` |
| CORS z `application.yml` (`/api/**` bez credentials, `/auth/**` z credentials) | ✅ gotowe | `config/CorsConfig`, `config/CorsProperties` |
| Mapowanie ról/uprawnień (String) → `GrantedAuthority` | ✅ gotowe | `security/authority/AuthorityMapper` |
| Logowanie `POST /auth/login` (login + hasło → access token) | ✅ gotowe | `security/authority/AuthController`, `AuthService`, `service/CustomUserDetailsService` |
| Podpisywanie JWT RS256 (klucz prywatny, `kid`) | ✅ gotowe | `security/jwt/JwtSigningConfig`, `security/jwt/JwtSigningProperties` |
| Weryfikacja JWT RS256: wiele kluczy publicznych po `kid`, `iss`, `aud`, `exp`, `sub` | ✅ gotowe | `security/jwt/JwtSecurityConfig` |
| Mapowanie claims → `GrantedAuthority`, `JwtAuthenticationConverter` | ✅ gotowe | `security/jwt/JwtAuthoritiesConverter`, `security/jwt/JwtSecurityConfig` |
| Role i uprawnienia jako enumy (`EmployeeRole` → zestaw `Permission`) | ✅ gotowe | `enums/EmployeeRole`, `enums/Permission` |
| Reguły dostępu do rekordów (uprawnienie „widok wszystkiego” LUB przypisanie), id typu `Long` | ⚠️ **nieużywalne** – uprawnienia `*_VIEW_ALL` nie istnieją w `Permission` (sekcja 4) | `security/access/ResourceAccessService` |
| Kontrakt JWT: `iss=crm-auth`, `aud=crm-api`, `sub`=id pracownika, `kid` | ✅ uzgodnione | `security/jwt/JwtProperties` |
| Klucze JWT | ✅ lokalnie `secrets/jwt-*.pem` (poza repozytorium, `kid=local-dev`); ⏳ inne środowiska do skonfigurowania | `application.yml` (`crm.security.jwt.*`) |
| Refresh token | ⏳ niezaimplementowany (`LoginResponse.refreshToken` = `null`) | sekcja 6 |
| Nazwy claimów `roles` / `permissions` | ⚠️ **robocze** – do potwierdzenia | `security/jwt/JwtProperties` |
| Uprawnienia „widok wszystkiego” (`PROJECT_VIEW_ALL`, `TASK_VIEW_ALL`, `CLIENT_VIEW_ALL`, `DESIGNER_VIEW_ALL`) | ❌ **brak w enumie `Permission`** – tylko domyślne nazwy w konfiguracji | `security/access/ResourceAccessProperties` |
| Sprawdzanie przypisań w bazie | ⚠️ **tymczasowe, zawsze odmawia** | `security/access/NotImplementedResourceAssignmentLookup` |
| `CrmApplicationTests` bez DataSource/JPA | ⚠️ tymczasowe – docelowo Testcontainers | `src/test/.../CrmApplicationTests` |

Pakiety (wszystkie w `pl.gg.crm`):

```
config/
  SecurityConfig          – łańcuch filtrów, PasswordEncoder, punkt włączenia JWT
  CorsConfig, CorsProperties
enums/
  Permission              – lista wszystkich uprawnień
  EmployeeRole            – role pracowników i przypisane im zestawy uprawnień
service/
  CustomUserDetailsService – ładowanie użytkownika po username (logowanie)
entity/
  CustomUserDetails       – rola + uprawnienia pracownika → GrantedAuthority przy logowaniu
security/
  authority/AuthorityMapper           – String → GrantedAuthority (role z ROLE_, uprawnienia bez prefiksu)
  authority/AuthController            – POST /auth/login
  authority/AuthService               – budowa claims i podpisanie access tokenu
  jwt/JwtProperties                   – kontrakt JWT (iss, aud, klucze publiczne per kid, nazwy claimów)
  jwt/JwtSigningProperties            – klucz prywatny/publiczny i kid do podpisywania (crm.security.jwt.signing.*)
  jwt/JwtSigningConfig                – JwtEncoder (RS256)
  jwt/JwtSecurityConfig               – JwtDecoder (RS256, kid, walidatory) + JwtAuthenticationConverter
  jwt/JwtAuthoritiesConverter         – claims → authorities
  user/CurrentUserIdResolver          – id pracownika (Long) z claimu sub
  access/ResourceAccessService        – bean "resourceAccess", kontrola dostępu do rekordów
  access/ResourceAccessProperties     – nazwy uprawnień „widok wszystkiego”
  access/ResourceAssignmentLookup     – PORT do bazy danych (interfejs)
  access/NotImplementedResourceAssignmentLookup – tymczasowa implementacja fail-closed
```

---

## 2. Architektura

### Łańcuch filtrów (`SecurityConfig`)

- `SessionCreationPolicy.STATELESS`, wyłączony request cache – serwer nie trzyma sesji.
- Wyłączone `httpBasic`, `formLogin`, `logout` – jedyną metodą uwierzytelnienia żądań API jest access token Bearer.
- Dostęp do endpointów:
  - `/api/public/**`, `/auth/login`, `/error` – publiczne (kolejne endpointy logowania dopisywać do `PUBLIC_ENDPOINTS`),
  - `POST /auth/change-password` – każdy uwierzytelniony użytkownik, także z tokenem dla hasła tymczasowego,
  - wszystko inne – wymaga uwierzytelnienia i tokenu bez `PASSWORD_CHANGE_REQUIRED` (inaczej `403`).
- **Konta pracowników**: nie ma publicznej rejestracji. Konto powstaje razem z pracownikiem (`POST /api/employees`, uprawnienie `EMPLOYEE_CREATE` = OWNER) w jednej transakcji: login jest generowany z imienia i nazwiska, hasło tymczasowe (16 znaków, `SecureRandom`) wraca tylko w tej odpowiedzi (`Cache-Control: no-store`), w bazie jest wyłącznie hash BCrypt. Konto ma `must_change_password = true`: logowanie zwraca wtedy `passwordChangeRequired: true` i token z jedynym uprawnieniem `PASSWORD_CHANGE_REQUIRED`. Po `POST /auth/change-password` flaga jest zdejmowana i wydawany jest token z pełnymi uprawnieniami.
- Odpowiedzi: brak/niepoprawny token → `401` z nagłówkiem `WWW-Authenticate: Bearer`, brak uprawnień → `403`.
- **JWT** włącza się automatycznie, gdy skonfigurowano co najmniej jeden klucz publiczny (powstaje wtedy bean `JwtDecoder`). Bez klucza wszystkie niepubliczne endpointy zwracają `401` (w logach jest ostrzeżenie przy starcie).
- **CSRF wyłączony**: access token jest w nagłówku `Authorization`, którego przeglądarka nie dołącza sama. Jedyne cookie (refresh token) dotyczy `/auth/**` i jest chronione przez `SameSite=Strict` oraz zasady z sekcji 6.

### CORS (`CorsConfig`)

Konfiguracja w `application.yml` (`crm.security.cors.*`):

| Klucz | Domyślnie |
|---|---|
| `allowed-origins` | `http://localhost:5173` (z `application.yml`, nadpisywalne zmienną `CORS_ALLOWED_ORIGINS`); brak wartości = żaden origin; `*` niedozwolone |
| `allowed-methods` | `GET, POST, PUT, PATCH, DELETE, OPTIONS` |
| `allowed-headers` | `Authorization, Content-Type, Accept` |
| `exposed-headers` | `Location` |
| `max-age` | `1h` |

- `/api/**` – **bez** credentials (token w nagłówku).
- `/auth/**` – **z** credentials, bo przeglądarka musi wysłać/odebrać cookie z refresh tokenem. Frontend wywołuje te endpointy z `credentials: 'include'`, a pozostałe API bez tego.

Adres produkcyjny frontendu ustawiamy zmienną środowiskową `CORS_ALLOWED_ORIGINS`.

---

## 3. Model ról i uprawnień (RBAC)

- Role i uprawnienia są zdefiniowane **w kodzie jako enumy** – to jedyne źródło prawdy:
  - `enums/Permission` – lista wszystkich uprawnień,
  - `enums/EmployeeRole` – role pracowników; każda rola ma stały zestaw uprawnień (`getPermissions()`).
- W bazie przechowywana jest tylko rola pracownika (`Employee.position` typu `EmployeeRole`). Nowe uprawnienie lub zmiana zestawu uprawnień roli wymaga zmiany w kodzie i wdrożenia.
- Przy logowaniu `CustomUserDetails` zamienia rolę na `ROLE_<ROLA>` i dodaje wszystkie uprawnienia roli (nazwy z `Permission`, bez prefiksu). `AuthService` umieszcza je w access tokenie (claimy `roles` / `permissions`), a `JwtAuthoritiesConverter` + `AuthorityMapper` odtwarzają z nich `GrantedAuthority` przy każdym żądaniu. Backend nie odpytuje bazy o uprawnienia per żądanie – zmiana roli zadziała najpóźniej po wygaśnięciu access tokenu (ok. 45 min).
- `AuthorityMapper` (używany przy odczycie JWT):
  - rola `OWNER` → `ROLE_OWNER` (do `hasRole('OWNER')`),
  - uprawnienie `CLIENT_CREATE` → `CLIENT_CREATE` (do `hasAuthority('CLIENT_CREATE')`),
  - uprawnienie z prefiksem `ROLE_` jest odrzucane – uprawnienie nie może „udawać” roli,
  - puste nazwy są pomijane.
- **Zalecenie: autoryzujemy po uprawnieniach, nie po rolach.** `hasRole(...)` w serwisach oznacza hardkodowanie reguł biznesowych. W `hasAuthority('...')` używać wyłącznie nazw z `Permission` – literówka lub nieistniejąca nazwa nie powoduje błędu, tylko `403` dla wszystkich (także OWNER).
- Spring Security 7 dodaje do uwierzytelnionego tokenu authority `FACTOR_BEARER` (informacja o metodzie uwierzytelnienia) – to normalne i nie koliduje z naszymi nazwami.

### Uprawnienia (`Permission`)

| Moduł | Uprawnienia |
|---|---|
| Pracownicy | `EMPLOYEE_READ`, `EMPLOYEE_CREATE`, `EMPLOYEE_UPDATE`, `EMPLOYEE_DELETE` |
| Klienci | `CLIENT_READ`, `CLIENT_CREATE`, `CLIENT_UPDATE`, `CLIENT_DELETE` |
| Projekty | `PROJECT_READ`, `PROJECT_CREATE`, `PROJECT_UPDATE` |
| Zadania | `TASK_READ`, `TASK_UPDATE` |
| Oferty | `OFFER_READ`, `OFFER_CREATE`, `OFFER_UPDATE` |
| Umowy | `CONTRACT_READ` |

### Role (`EmployeeRole`)

| Rola | Uprawnienia |
|---|---|
| `OWNER` | wszystkie wartości `Permission` (`Permission.values()`) |
| `OFFICE_WORKER` | `EMPLOYEE_READ`, `CLIENT_READ`, `CLIENT_CREATE`, `CLIENT_UPDATE`, `CLIENT_DELETE`, `PROJECT_READ`, `PROJECT_CREATE`, `PROJECT_UPDATE`, `TASK_READ`, `OFFER_READ`, `OFFER_CREATE`, `OFFER_UPDATE`, `CONTRACT_READ` |
| `PRODUCTION_WORKER` | `PROJECT_READ`, `TASK_READ`, `TASK_UPDATE` |

Dodając uprawnienie do `Permission`, OWNER dostaje je automatycznie; pozostałym rolom trzeba je dopisać ręcznie w `EmployeeRole`.

W `Permission` **nie ma** uprawnień „widok wszystkiego” (`*_VIEW_ALL`) ani uprawnień dla projektantów, dokumentów czy kalendarza – patrz sekcja 4.

---

## 4. Używanie `@PreAuthorize`

Samo uprawnienie (moduł / operacja):

```java
@PreAuthorize("hasAuthority('CLIENT_CREATE')")
public ClientDto create(CreateClientRequest request) { ... }
```

Tak zabezpieczone są obecnie m.in. `ClientService` / `ClientAddressService` (`CLIENT_*`) i `EmployeeController` (`EMPLOYEE_*`).

### Dostęp do konkretnego rekordu (`@resourceAccess`) – ⚠️ na razie nie używać

Bean `resourceAccess` (`ResourceAccessService`) udostępnia `canAccessProject`, `canAccessTask`, `canAccessClient`, `canAccessDesigner` – każda przyjmuje `Authentication` i id rekordu (`Long`).

Reguła: **uwierzytelniony** ORAZ (**ma uprawnienie „widok wszystkiego”** dla zasobu LUB **`ResourceAssignmentLookup` potwierdza przypisanie**). Metody nie sprawdzają bazowego uprawnienia (`*_READ`) – trzeba je łączyć z `hasAuthority(...)`.

**Obecny stan – każde wywołanie `@resourceAccess.canAccess*` zwraca `false` dla wszystkich, także dla OWNER:**

- Uprawnienia „widok wszystkiego” są brane z `ResourceAccessProperties` (`crm.security.access.*`, domyślnie `PROJECT_VIEW_ALL`, `TASK_VIEW_ALL`, `CLIENT_VIEW_ALL`, `DESIGNER_VIEW_ALL`). **Żadne z nich nie istnieje w enumie `Permission`**, więc nikt ich nie ma w tokenie – nawet OWNER (`Permission.values()`).
- `ResourceAssignmentLookup` ma tylko tymczasową implementację `NotImplementedResourceAssignmentLookup`, która zawsze odmawia.

Przykład, który **nie działa** (403 dla wszystkich): `hasAuthority('CLIENT_READ') and @resourceAccess.canAccessClient(authentication, #clientId)`.

Aby `@resourceAccess` zaczęło działać, trzeba:

1. Dodać do `Permission` uprawnienia `*_VIEW_ALL` (albo przestawić `crm.security.access.*` na istniejące nazwy) i przypisać je odpowiednim rolom w `EmployeeRole` (OWNER dostanie je automatycznie).
2. Zaimplementować `ResourceAssignmentLookup` (sekcja 7), żeby role bez `*_VIEW_ALL` (np. `PRODUCTION_WORKER`) widziały przypisane do siebie rekordy.

Docelowy zapis po spełnieniu tych warunków:

```java
@PreAuthorize("hasAuthority('TASK_READ') and @resourceAccess.canAccessTask(authentication, #taskId)")
public TaskDto getTask(Long taskId) { ... }

@PreAuthorize("hasAuthority('CLIENT_READ') and @resourceAccess.canAccessClient(authentication, #clientId)")
public ClientDto getClient(Long clientId) { ... }
```

Do tego czasu ograniczenia „tylko moje rekordy” realizować w serwisie / zapytaniu do bazy. Listy (np. „moje zadania”) filtrujemy w zapytaniu (np. po `assigneeId` = id zalogowanego pracownika). Id pracownika daje `CurrentUserIdResolver.resolveUserId(authentication)`. `@PostFilter` na dużych kolekcjach nie jest zalecany.

---

## 5. JWT RS256 – kontrakt, wystawianie i weryfikacja

Backend sam wystawia i sam weryfikuje access tokeny:

- **Wystawianie** – `POST /auth/login` (`AuthController`) uwierzytelnia login i hasło przez `AuthenticationManager` (`DaoAuthenticationProvider` + `CustomUserDetailsService`, BCrypt), a `AuthService` buduje claims i podpisuje token beanem `JwtEncoder` z `JwtSigningConfig` (klucz prywatny RSA, `kid` z `crm.security.jwt.signing.key-id`). Odpowiedź: `LoginResponse(accessToken, refreshToken, tokenType="Bearer")` – `refreshToken` jest na razie zawsze `null` (sekcja 6).
- **Weryfikacja** – `JwtSecurityConfig` tworzy `JwtDecoder` z kluczy publicznych (`crm.security.jwt.public-keys`), a `SecurityConfig` włącza Resource Server dla każdego żądania z nagłówkiem `Authorization: Bearer ...`.

### Uzgodniony kontrakt

| Element | Wartość |
|---|---|
| Algorytm | RS256 (inne, np. HS256, są odrzucane) |
| Nagłówek `kid` | **obowiązkowy** – token bez `kid` lub z nieznanym `kid` jest odrzucany |
| `iss` | `crm-auth` |
| `aud` | `crm-api` |
| `sub` | id pracownika (`Long` zapisany jako String, np. `"7"`) – obowiązkowy |
| `exp` | obowiązkowy; access token ważny ok. **45 min** |
| `roles`, `permissions` | listy Stringów – **nazwy robocze, do potwierdzenia** |

Przykładowy payload:

```json
{
  "iss": "crm-auth",
  "aud": "crm-api",
  "sub": "7",
  "roles": ["OFFICE_WORKER"],
  "permissions": ["CLIENT_READ", "CLIENT_CREATE", "TASK_READ"],
  "iat": 1700000000,
  "exp": 1700002700
}
```

- **Payload JWT jest jawny** (Base64URL, nie szyfrowany) – nie umieszczać w nim danych wrażliwych.
- `iss` nie jest URL-em, więc w kodzie nie używać `Jwt#getIssuer()` (rzuca wyjątek) – czytać `jwt.getClaimAsString("iss")`.
- Wszystkie wartości można zmienić w `crm.security.jwt.*` bez zmian w kodzie (`JwtProperties`).

### Klucze i rotacja

Konfiguracja w `application.yml` (`crm.security.jwt.*`) – dwa niezależne zestawy:

| Klucz | Do czego | Klasa |
|---|---|---|
| `signing.private-key` | klucz prywatny RSA (PEM PKCS#8, `-----BEGIN PRIVATE KEY-----`) – podpisywanie | `JwtSigningProperties` → `JwtSigningConfig` |
| `signing.public-key` | klucz publiczny z tej samej pary (PEM X.509) | `JwtSigningProperties` → `JwtSigningConfig` |
| `signing.key-id` | `kid` wpisywany do nagłówka wystawianych tokenów | `JwtSigningProperties` |
| `public-keys.<kid>` | klucze publiczne akceptowane przy weryfikacji, mapowane po `kid` | `JwtProperties` → `JwtSecurityConfig` |

Lokalnie (`application.yml`):

```yaml
crm:
  security:
    jwt:
      public-keys:
        local-dev: file:./secrets/jwt-public.pem
      signing:
        private-key: file:./secrets/jwt-private.pem
        public-key: file:./secrets/jwt-public.pem
        key-id: local-dev
```

- **`signing.key-id` musi mieć odpowiadający wpis w `public-keys`** z tym samym kluczem publicznym – inaczej tokeny wystawione przez `/auth/login` zostaną odrzucone przy weryfikacji (`401`).
- Katalog `secrets/` jest w `.gitignore` – każdy generuje parę kluczy lokalnie, np.:
  ```bash
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out secrets/jwt-private.pem
  openssl rsa -in secrets/jwt-private.pem -pubout -out secrets/jwt-public.pem
  ```
  Na innych środowiskach ścieżki ustawiać zmiennymi środowiskowymi / secretami. Klucza prywatnego **nigdy nie commitować**.
- Klucze `signing.*` są wymagane (`@NotNull` / `@NotBlank`), a brak lub nieczytelny plik klucza (podpisującego lub publicznego) → aplikacja nie wystartuje (błąd konfiguracji jest widoczny od razu).
- **Rotacja**: dodajemy nowy klucz publiczny do `public-keys` obok starego, przestawiamy `signing.*` na nową parę i nowy `key-id`, a po wygaśnięciu starych tokenów (≥ 45 min) usuwamy stary wpis z `public-keys`:
  ```yaml
  public-keys:
    "[2026-11]": file:/run/secrets/jwt-2026-11.pub.pem
    "[2027-02]": file:/run/secrets/jwt-2027-02.pub.pem
  signing:
    private-key: file:/run/secrets/jwt-2027-02.pem
    public-key: file:/run/secrets/jwt-2027-02.pub.pem
    key-id: "2027-02"
  ```
  Klucze map w `"[...]"` są zachowywane dosłownie (bez nawiasów Spring usuwa np. kropki z `kid`).

---

## 6. Refresh token (do zaimplementowania)

Na razie nie istnieje: `/auth/login` zwraca tylko access token (`refreshToken` = `null`), nie ma endpointów `/auth/refresh` ani `/auth/logout`. Po wygaśnięciu access tokenu (45 min) trzeba zalogować się ponownie.

Uzgodnione: refresh token ważny **30 dni**, trzymany w cookie `HttpOnly; Secure; SameSite=Strict`, w bazie tylko jego **hash**.

Wymagania i zalecenia dla implementacji:

- Cookie: `HttpOnly; Secure; SameSite=Strict; Path=/auth` (wtedy cookie leci tylko do endpointów `/auth/**`, nie do całego API). Przeglądarki traktują `http://localhost` jako bezpieczny kontekst, więc `Secure` działa też lokalnie.
- Hash: refresh token to losowa wartość o wysokiej entropii (np. 32 bajty z `SecureRandom`), więc wystarczy SHA-256 – BCrypt nie jest potrzebny.
- Rotacja przy każdym odświeżeniu (nowy refresh token, stary unieważniony); użycie już unieważnionego tokenu = podejrzenie kradzieży → unieważnić całą rodzinę tokenów użytkownika.
- `SameSite=Strict` działa tylko, gdy frontend i API są w **tej samej witrynie** (ta sama domena rejestrowalna, np. `app.firma.pl` i `api.firma.pl`; porty się nie liczą, więc `localhost:5173` + `localhost:8080` jest OK). Przy różnych domenach cookie nie zostanie wysłane – do uwzględnienia przy wyborze adresu produkcyjnego.
- Ochrona CSRF endpointów `/auth/refresh` / `/auth/logout` (Spring CSRF jest wyłączony): `SameSite=Strict` + CORS z listą originów + wymaganie `Content-Type: application/json` (wymusza preflight). Opcjonalnie dodatkowo sprawdzać nagłówek `Origin` w tych endpointach.
- Endpoint odświeżania musi być publiczny z punktu widzenia filtra Bearer (access token może już wygasnąć) – dopisać go do `PUBLIC_ENDPOINTS` w `SecurityConfig`. Frontend nie powinien wysyłać nagłówka `Authorization` do endpointów publicznych (niepoprawny/wygasły token = `401`).
- Nowy access token przy odświeżaniu wystawiać tak jak przy logowaniu (`AuthService`, aktualna rola pracownika z bazy).

---

## 7. Miejsca wymagające integracji

### Z bazą danych (TODO(DB))

1. **`ResourceAssignmentLookup`** – zaimplementować (np. jako `@Component` z zapytaniami `existsBy...`). `employeeId` to `Long` z claimu `sub`:
   - `isTaskAssignedTo(employeeId, taskId)` – zadanie ma jednego pracownika (`existsByIdAndAssigneeId`),
   - `isClientInAssignedProject(employeeId, clientId)` – projekt ma jednego klienta: istnieje projekt tego klienta, do którego przypisany jest pracownik,
   - `isAssignedToProject(employeeId, projectId)` – relacja pracownik ↔ projekt do ustalenia,
   - `isDesignerInAssignedProject(employeeId, designerId)` – relacja projektant ↔ projekt do ustalenia.
2. **Usunąć `NotImplementedResourceAssignmentLookup`** – pozostawienie obu implementacji celowo kończy się błędem startu.
3. **`*_VIEW_ALL`** – dodać uprawnienia „widok wszystkiego” do enuma `Permission` i rolom w `EmployeeRole` (albo zmienić nazwy w `ResourceAccessProperties` / `crm.security.access.*`). Bez tego `@resourceAccess.canAccess*` odmawia wszystkim (sekcja 4).
4. **`CrmApplicationTests`** – po dodaniu Testcontainers (PostgreSQL) usunąć wykluczenia DataSource/JPA.

### Z logowaniem (TODO(JWT) / TODO(LOGIN))

1. **`JwtProperties`** – potwierdzić nazwy claimów `roles` / `permissions`.
2. **Klucze na środowiskach** – ustawić `crm.security.jwt.signing.*` i pasujący wpis `crm.security.jwt.public-keys.<kid>` dla każdego środowiska innego niż lokalne (sekcja 5).
3. **Refresh token** – zaimplementować wg sekcji 6 i dopisać `/auth/refresh` (oraz ew. `/auth/logout`) do `PUBLIC_ENDPOINTS` w `SecurityConfig`. Gałąź „brak JwtDecoder” w `SecurityConfig` można usunąć, gdy `public-keys` będzie ustawione na wszystkich środowiskach.
4. **`CurrentUserIdResolver`** – obsłużyć inne typy `Authentication`, jeżeli powstaną.

---

## 8. Otwarte kwestie

- Nazwy claimów z rolami i uprawnieniami (`roles` / `permissions` – robocze).
- Nazwy i przypisanie do ról uprawnień „widok wszystkiego” (`*_VIEW_ALL`) – obecnie brak w `Permission`.
- Relacje pracownik ↔ projekt i projektant ↔ projekt.
- Docelowy adres frontendu i API (wpływa na CORS i działanie `SameSite=Strict`).

---

## 9. Znane ograniczenia

- Bez wpisu w `public-keys` wszystkie niepubliczne endpointy zwracają `401` (stan zamierzony), także dla tokenów wystawionych przez `/auth/login`.
- Brak refresh tokenu – sesja kończy się po ~45 min.
- Kontrola dostępu do rekordów (`@resourceAccess.canAccess*`) odmawia obecnie **wszystkim**, także OWNER: uprawnienia `*_VIEW_ALL` nie istnieją w `Permission`, a `ResourceAssignmentLookup` nie ma implementacji.
- Uprawnienia w JWT są aktualne na moment wystawienia tokenu (do ~45 min opóźnienia po zmianie roli pracownika). Natychmiastowe odebranie dostępu wymagałoby sprawdzania uprawnień w bazie per żądanie.
- Klucze (podpisujący i publiczne) są wczytywane przy starcie – rotacja wymaga restartu (docelowo można przejść na endpoint JWKS).
- Testy weryfikacji JWT używają efemerycznych kluczy RSA generowanych w pamięci przy każdym uruchomieniu (żaden klucz nie jest w repozytorium).
- Brak rate limitingu, audytu i blokady kont – poza zakresem tego etapu.
