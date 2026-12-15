import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/utils/cx';
import styles from './Button.module.scss';

/** `danger` - wyłącznie dla operacji nieodwracalnych (np. usunięcie klienta). */
export type ButtonVariant = 'accent' | 'dark' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Ikona przed etykietą (np. `<Plus size={14} />`). */
  icon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'accent',
  icon,
  fullWidth = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.button, styles[variant], fullWidth && styles.fullWidth, className)}
      {...rest}
    >
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
}
