import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Ochrona przed utratą niezapisanych zmian: przejście do innej strony aplikacji jest wstrzymywane do
 * potwierdzenia (`blocker.state === 'blocked'`), a zamknięcie lub odświeżenie karty wyświetla ostrzeżenie
 * przeglądarki. `allowNavigation` - wyłącza ochronę na czas zapisu (przejście po udanym zapisie).
 */
export function useUnsavedChangesGuard(when: boolean) {
  const allowedRef = useRef(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when && !allowedRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!when) {
      return undefined;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!allowedRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [when]);

  /** `true` - przejście po udanym zapisie nie wymaga potwierdzenia; `false` - ochrona znów aktywna. */
  const allowNavigation = useCallback((allowed = true) => {
    allowedRef.current = allowed;
  }, []);

  return { blocker, allowNavigation };
}
