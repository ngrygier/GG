/// <reference types="vite/client" />

/** Zmienne środowiskowe dostępne w kodzie przeglądarki (tylko z prefiksem VITE_). Szablon: .env.example. */
interface ImportMetaEnv {
  /** Bazowy adres API; puste = ten sam origin co frontend (proxy). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
