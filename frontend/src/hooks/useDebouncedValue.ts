import { useEffect, useState } from 'react';

/** Wartość opóźniona o `delayMs` od ostatniej zmiany (np. tekst wyszukiwarki przed zapytaniem do API). */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timeoutId);
  }, [value, delayMs]);

  return debounced;
}
