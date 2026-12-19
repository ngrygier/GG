import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { CircleCheck, X } from 'lucide-react';
import { IconButton } from './IconButton';
import { ToastContext } from './ToastContext';
import styles from './ToastProvider.module.scss';

const TOAST_DURATION_MS = 5_000;

interface Toast {
  message: string;
}

/**
 * Komunikaty o powodzeniu operacji (np. zapis, usunięcie) w rogu ekranu. Pokazywany jest jeden - najnowszy -
 * i znika sam po kilku sekundach. Błędy pokazują formularze i okna, żeby nie zniknęły przed przeczytaniem.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const showToast = useCallback((message: string) => setToast({ message }), []);

  // Nowy obiekt przy każdym wywołaniu - ten sam tekst pokazany ponownie też odlicza czas od początku.
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timeoutId = window.setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* Region jest zawsze w drzewie - czytniki ekranu ogłaszają tylko zmiany istniejącego elementu. */}
      <div className={styles.region} role="status">
        {toast && (
          <div className={styles.toast}>
            <CircleCheck className={styles.icon} size={18} aria-hidden="true" />
            <p className={styles.message}>{toast.message}</p>
            <IconButton label="Zamknij komunikat" onClick={() => setToast(null)}>
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
