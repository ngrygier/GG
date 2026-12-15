import { useCallback, useId, useRef, type ReactNode } from 'react';
import { useClickOutside } from '@/hooks/useClickOutside';
import styles from './Popover.module.scss';

interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Element otwierający - dostaje atrybuty ARIA i obsługę kliknięcia. */
  renderTrigger: (props: {
    'aria-expanded': boolean;
    'aria-controls': string;
    onClick: () => void;
  }) => ReactNode;
  /** Opis panelu dla czytników ekranu. */
  label: string;
  children: ReactNode;
}

/** Panel rozwijany pod przyciskiem (np. filtry). Zamyka się po kliknięciu obok i klawiszem Escape. */
export function Popover({ open, onOpenChange, renderTrigger, label, children }: PopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  useClickOutside(containerRef, close, open);

  return (
    <div ref={containerRef} className={styles.container}>
      {renderTrigger({
        'aria-expanded': open,
        'aria-controls': panelId,
        onClick: () => onOpenChange(!open),
      })}
      {open && (
        <div id={panelId} role="dialog" aria-label={label} className={styles.panel}>
          {children}
        </div>
      )}
    </div>
  );
}
