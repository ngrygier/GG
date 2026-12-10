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
| CORS z `application.properties` (`/api/**` bez credentials, `/auth/**` z credentials) | ✅ gotowe | `config/CorsConfig`, `config/CorsProperties` |
| Mapowanie ról/uprawnień (String) → `GrantedAuthority` | ✅ gotowe | `security/authority/AuthorityMapper` |
| Weryfikacja JWT RS256: wiele kluczy publicznych po `kid`, `iss`, `aud`, `exp`, `sub` | ✅ gotowe | `security/jwt/JwtSecurityConfig` |
| Mapowanie claims → `GrantedAuthority`, `JwtAuthenticationConverter` | ✅ gotowe | `security/jwt/JwtAuthoritiesConverter`, `security/jwt/JwtSecurityConfig` |
| Role i uprawnienia jako enumy (`EmployeeRole` → zestaw `Permission`) | ✅ gotowe | `enums/EmployeeRole`, `enums/Permission` |
| Reguły dostępu do rekordów (uprawnienie „widok wszystkiego” LUB przypisanie), id typu `Long` | ⚠️ **nieużywalne** – uprawnienia `*_VIEW_ALL` nie istnieją w `Permission` (sekcja 4) | `security/access/ResourceAccessService` |
| Kontrakt JWT: `iss=crm-auth`, `aud=crm-api`, `sub`=id pracownika, `kid` | ✅ uzgodnione | `security/jwt/JwtProperties` |
| Włączenie JWT | ⏳ czeka na plik klucza publicznego | `application.properties` (`crm.security.jwt.public-keys[...]`) |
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
entity/
  CustomUserDetails       – rola + uprawnienia pracownika → GrantedAuthority przy logowaniu
security/
  authority/AuthorityMapper           – String → GrantedAuthority (role z ROLE_, uprawnienia bez prefiksu)
  jwt/JwtProperties                   – kontrakt JWT (iss, aud, klucze publiczne per kid, nazwy claimów)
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
  - wszystko inne – wymaga uwierzytelnienia.
- Odpowiedzi: brak/niepoprawny token → `401` z nagłówkiem `WWW-Authenticate: Bearer`, brak uprawnień → `403`.
- **JWT** włącza się automatycznie, gdy skonfigurowano co najmniej jeden klucz publiczny (powstaje wtedy bean `JwtDecoder`). Bez klucza wszystkie niepubliczne endpointy zwracają `401` (w logach jest ostrzeżenie przy starcie).
- **CSRF wyłączony**: access token jest w nagłówku `Authorization`, którego przeglądarka nie dołącza sama. Jedyne cookie (refresh token) dotyczy `/auth/**` i jest chronione przez `SameSite=Strict` oraz zasady z sekcji 6.

### CORS (`CorsConfig`)

Konfiguracja w `application.properties` (`crm.security.cors.*`):

| Klucz | Domyślnie |
|---|---|
| `allowed-origins` | `http://localhost:5173` (z `application.properties`); brak wartości = żaden origin; `*` niedozwolone |
| `allowed-methods` | `GET, POST, PUT, PATCH, DELETE, OPTIONS` |
| `allowed-headers` | `Authorization, Content-Type, Accept` |
| `exposed-headers` | `Location` |
| `max-age` | `1h` |

- `/api/**` – **bez** credentials (token w nagłówku).
- `/auth/**` – **z** credentials, bo przeglądarka musi wysłać/odebrać cookie z refresh tokenem. Frontend wywołuje te endpointy z `credentials: 'include'`, a pozostałe API bez tego.

Adres produkcyjny frontendu ustawiamy np. zmienną środowiskową `CRM_SECURITY_CORS_ALLOWED_ORIGINS`.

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

## 5. JWT RS256 – kontrakt i weryfikacja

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

- Ten moduł zna **wyłącznie klucze publiczne** i tylko weryfikuje tokeny. Podpisywanie (klucz prywatny) należy do modułu logowania i powinno być w osobnym pakiecie/klasie. Klucz prywatny wczytywany ze zmiennej środowiskowej / secretu, **nigdy z repozytorium**.
- Konfiguracja kluczy publicznych (PEM `-----BEGIN PUBLIC KEY-----`), mapowanych po `kid`:
  ```properties
  crm.security.jwt.public-keys[2026-11]=file:${CRM_JWT_PUBLIC_KEY_PATH}
  ```
- **Rotacja**: dodajemy nowy klucz obok starego, moduł logowania zaczyna podpisywać nowym `kid`, a po wygaśnięciu starych tokenów (≥ 45 min) stary wpis można usunąć:
  ```properties
  crm.security.jwt.public-keys[2026-11]=file:/run/secrets/jwt-2026-11.pub.pem
  crm.security.jwt.public-keys[2027-02]=file:/run/secrets/jwt-2027-02.pub.pem
  ```
  Nawiasy `[...]` w nazwie są potrzebne, aby `kid` z myślnikami/kropkami został zachowany dosłownie.
- Brak lub nieczytelny plik klucza → aplikacja nie wystartuje (błąd konfiguracji jest widoczny od razu).

---

## 6. Refresh token (dla modułu logowania)

Uzgodnione: refresh token ważny **30 dni**, trzymany w cookie `HttpOnly; Secure; SameSite=Strict`, w bazie tylko jego **hash**.

Wymagania i zalecenia po stronie modułu logowania:

- Cookie: `HttpOnly; Secure; SameSite=Strict; Path=/auth` (wtedy cookie leci tylko do endpointów `/auth/**`, nie do całego API). Przeglądarki traktują `http://localhost` jako bezpieczny kontekst, więc `Secure` działa też lokalnie.
- Hash: refresh token to losowa wartość o wysokiej entropii (np. 32 bajty z `SecureRandom`), więc wystarczy SHA-256 – BCrypt nie jest potrzebny.
- Rotacja przy każdym odświeżeniu (nowy refresh token, stary unieważniony); użycie już unieważnionego tokenu = podejrzenie kradzieży → unieważnić całą rodzinę tokenów użytkownika.
- `SameSite=Strict` działa tylko, gdy frontend i API są w **tej samej witrynie** (ta sama domena rejestrowalna, np. `app.firma.pl` i `api.firma.pl`; porty się nie liczą, więc `localhost:5173` + `localhost:8080` jest OK). Przy różnych domenach cookie nie zostanie wysłane – do uwzględnienia przy wyborze adresu produkcyjnego.
- Ochrona CSRF endpointów `/auth/refresh` / `/auth/logout` (Spring CSRF jest wyłączony): `SameSite=Strict` + CORS z listą originów + wymaganie `Content-Type: application/json` (wymusza preflight). Opcjonalnie dodatkowo sprawdzać nagłówek `Origin` w tych endpointach.
- Endpoint odświeżania musi być publiczny z punktu widzenia filtra Bearer (access token może już wygasnąć) – dopisać go do `PUBLIC_ENDPOINTS` w `SecurityConfig`. Frontend nie powinien wysyłać nagłówka `Authorization` do endpointów publicznych (niepoprawny/wygasły token = `401`).
- Do haszowania haseł użytkowników użyć beana `PasswordEncoder` (BCrypt); do budowania authorities – `AuthorityMapper.toAuthorities(roles, permissions)`.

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
2. **`application.properties`** – ustawić `crm.security.jwt.public-keys[<kid>]` dla każdego środowiska.
3. **`SecurityConfig`** – dopisać kolejne publiczne endpointy `/auth/...` do `PUBLIC_ENDPOINTS`; po skonfigurowaniu kluczy we wszystkich środowiskach można usunąć gałąź „brak JwtDecoder”.
4. **`CurrentUserIdResolver`** – obsłużyć inne typy `Authentication`, jeżeli powstaną.

---

## 8. Otwarte kwestie

- Nazwy claimów z rolami i uprawnieniami (`roles` / `permissions` – robocze).
- Nazwy i przypisanie do ról uprawnień „widok wszystkiego” (`*_VIEW_ALL`) – obecnie brak w `Permission`.
- Relacje pracownik ↔ projekt i projektant ↔ projekt.
- Docelowy adres frontendu i API (wpływa na CORS i działanie `SameSite=Strict`).

---

## 9. Znane ograniczenia

- Bez skonfigurowanego klucza publicznego wszystkie niepubliczne endpointy zwracają `401` (stan zamierzony).
- Kontrola dostępu do rekordów (`@resourceAccess.canAccess*`) odmawia obecnie **wszystkim**, także OWNER: uprawnienia `*_VIEW_ALL` nie istnieją w `Permission`, a `ResourceAssignmentLookup` nie ma implementacji.
- Uprawnienia w JWT są aktualne na moment wystawienia tokenu (do ~45 min opóźnienia po zmianie roli pracownika). Natychmiastowe odebranie dostępu wymagałoby sprawdzania uprawnień w bazie per żądanie.
- Klucze publiczne są wczytywane przy starcie – dodanie nowego klucza wymaga restartu (docelowo można przejść na endpoint JWKS).
- Testy weryfikacji JWT używają efemerycznych kluczy RSA generowanych w pamięci przy każdym uruchomieniu (żaden klucz nie jest w repozytorium).
- Brak rate limitingu, audytu i blokady kont – poza zakresem tego etapu.
