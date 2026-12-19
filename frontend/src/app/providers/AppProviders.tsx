import { useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { createQueryClient } from '@/app/queryClient';
import { AuthProvider } from '@/auth/AuthProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';

interface AppProvidersProps {
  children: ReactNode;
}

/** Globalni providerzy aplikacji. AuthProvider jest wewnątrz React Query - przy wylogowaniu czyści cache. */
export function AppProviders({ children }: AppProvidersProps) {
  // useState zamiast stałej modułu: jeden QueryClient na instancję aplikacji (łatwiejsze testy).
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
