import { useEffect, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Tekst wyszukiwarki zsynchronizowany z parametrem `q` w URL:
 *  - wpisywanie aktualizuje URL po 300 ms przerwy (jedno zapytanie do API zamiast jednego na znak),
 *  - zmiana URL z zewnątrz (przycisk "wstecz", "Wyczyść filtry") aktualizuje pole.
 */
export function useSearchText(
  urlQuery: string | undefined,
  commit: (query: string | undefined) => void,
) {
  const [text, setText] = useState(urlQuery ?? '');
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);

  // Zmiana `q` w URL spoza pola - dostosowanie stanu w trakcie renderowania (wzorzec z dokumentacji Reacta).
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    if ((urlQuery ?? '') !== text.trim()) {
      setText(urlQuery ?? '');
    }
  }

  const debouncedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    // Zapis tylko wtedy, gdy wartość się ustabilizowała - inaczej reset pola z zewnątrz
    // zostałby nadpisany starą, opóźnioną wartością.
    if (debouncedText !== text) {
      return;
    }
    const nextQuery = debouncedText.trim() || undefined;
    if (nextQuery !== urlQuery) {
      commit(nextQuery);
    }
  }, [debouncedText, text, urlQuery, commit]);

  return [text, setText] as const;
}
