# features/

Moduły domenowe - jeden katalog na moduł backendu (np. `clients/`, `employees/`, `projects/`).
Na tym etapie celowo pusty: widoki modułów powstaną po przeglądzie szkieletu.

Układ modułu:

```
features/<moduł>/
  api.ts        wywołania http.* tylko dla istniejących endpointów backendu
  types.ts      typy TS odpowiadające DTO backendu (te same nazwy pól)
  schemas.ts    walidacja formularzy z limitami zgodnymi z backendem
  hooks/        hooki React Query (useQuery / useMutation)
  components/   komponenty modułu (+ *.module.scss)
  pages/        strony podpinane w app/router.tsx
```

Moduł nie importuje plików z innego modułu - wspólny kod trafia do `api/`, `auth/`, `components/` lub `utils/`.
