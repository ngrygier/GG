import type { ReactNode } from 'react';
import { cx } from '@/utils/cx';
import { STATUS_FILTER_LABELS, STATUS_TONES } from '../format';
import { OFFER_STATUSES, type OfferStatus } from '../types';
import styles from './OfferStatusTabs.module.scss';

interface OfferStatusTabsProps {
  value: OfferStatus | undefined;
  onChange: (status: OfferStatus | undefined) => void;
  /** Główna akcja widoku po prawej stronie paska (np. "Utwórz"). */
  action?: ReactNode;
}

const TABS: readonly { status?: OfferStatus; label: string }[] = [
  { label: 'Wszystkie' },
  ...OFFER_STATUSES.map((status) => ({ status, label: STATUS_FILTER_LABELS[status] })),
];

/**
 * Pasek nad listą ofert (jak zakładki modułu Projekty w Figmie): filtr statusu - wybrany ma ciemne tło,
 * pozostałe jasne z kolorową kropką statusu - i główna akcja po prawej.
 */
export function OfferStatusTabs({ value, onChange, action }: OfferStatusTabsProps) {
  return (
    <div className={styles.header}>
      <div className={styles.tabs} role="group" aria-label="Filtr statusu ofert">
        {TABS.map((tab) => {
          const selected = tab.status === value;
          return (
            <button
              key={tab.label}
              type="button"
              aria-pressed={selected}
              className={cx(styles.tab, selected && styles.active)}
              onClick={() => onChange(tab.status)}
            >
              {tab.status && (
                <span
                  className={cx(styles.dot, styles[STATUS_TONES[tab.status]])}
                  aria-hidden="true"
                />
              )}
              {tab.label}
            </button>
          );
        })}
      </div>
      {action}
    </div>
  );
}
