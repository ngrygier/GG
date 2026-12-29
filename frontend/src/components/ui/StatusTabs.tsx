import type { ReactNode } from 'react';
import { cx } from '@/utils/cx';
import type { StatusTone } from './StatusBadge';
import styles from './StatusTabs.module.scss';

export interface StatusTab<T extends string> {
  /** `undefined` - przycisk "Wszystkie" (bez filtra). */
  value?: T;
  label: string;
  /** Kolor kropki statusu (jak w `StatusBadge`). */
  tone?: StatusTone;
}

interface StatusTabsProps<T extends string> {
  tabs: readonly StatusTab<T>[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
  /** Etykieta grupy dla czytników ekranu, np. "Filtr statusu ofert". */
  label: string;
  /** Główna akcja widoku po prawej stronie paska (np. "Utwórz"). */
  action?: ReactNode;
}

/**
 * Pasek nad listą modułu (jak zakładki modułu Projekty w Figmie): filtr statusu - wybrany ma ciemne tło,
 * pozostałe jasne z kolorową kropką statusu - i główna akcja po prawej.
 */
export function StatusTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  action,
}: StatusTabsProps<T>) {
  return (
    <div className={styles.header}>
      <div className={styles.tabs} role="group" aria-label={label}>
        {tabs.map((tab) => {
          const selected = tab.value === value;
          return (
            <button
              key={tab.label}
              type="button"
              aria-pressed={selected}
              className={cx(styles.tab, selected && styles.active)}
              onClick={() => onChange(tab.value)}
            >
              {tab.tone && <span className={cx(styles.dot, styles[tab.tone])} aria-hidden="true" />}
              {tab.label}
            </button>
          );
        })}
      </div>
      {action}
    </div>
  );
}
