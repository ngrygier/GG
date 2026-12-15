import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

/** Domyślny adres Spring Boot uruchomionego lokalnie (`mvnw spring-boot:run`). */
const DEFAULT_BACKEND_URL = 'http://localhost:8080';

/**
 * Port serwera deweloperskiego. Musi zgadzać się z domyślnym originem CORS backendu
 * (`crm.security.cors.allowed-origins` = http://localhost:5173), dlatego `strictPort`.
 */
const DEV_PORT = 5173;

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  // Prefiks '' wczytuje także zmienne bez VITE_ (np. BACKEND_URL). Są używane tylko tutaj, w konfiguracji -
  // do kodu przeglądarki trafiają wyłącznie zmienne z prefiksem VITE_.
  const env = loadEnv(mode, projectRoot, '');
  const backendUrl = env.BACKEND_URL || DEFAULT_BACKEND_URL;

  // changeOrigin: false - backend dostaje nagłówek Host frontendu (localhost:5173), więc:
  //  * żądanie jest dla Springa same-origin (CORS nie jest potrzebny w trybie deweloperskim),
  //  * nagłówek Location z odpowiedzi 201 wskazuje adres frontendu, a nie bezpośrednio backend.
  const backendProxy: ProxyOptions = {
    target: backendUrl,
    changeOrigin: false,
  };

  // Klucze zaczynające się od '^' są wyrażeniami regularnymi. Ukośnik na końcu sprawia, że proxy
  // przechwytuje tylko /api/** i /auth/**, a nie np. trasę SPA /authors.
  const proxy: Record<string, ProxyOptions> = {
    '^/api/': backendProxy,
    '^/auth/': backendProxy,
  };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    dev: {
      // Sourcemapy JS i SCSS w serwerze deweloperskim (zastępuje przestarzałe css.devSourcemap).
      sourcemap: { js: true, css: true },
    },
    css: {
      modules: {
        // `.page-title` w *.module.scss jest dostępne w TSX jako `styles.pageTitle`.
        localsConvention: 'camelCaseOnly',
      },
    },
    server: {
      port: DEV_PORT,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy,
    },
  };
});
