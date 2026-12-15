import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/utils/cx';
import styles from './IconButton.module.scss';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Opis dla czytników ekranu - przycisk nie ma widocznej etykiety. */
  label: string;
  children: ReactNode;
  /** Wyróżnienie, np. gdy filtry są aktywne. */
  active?: boolean;
}

export function IconButton({
  label,
  children,
  active = false,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(styles.iconButton, active && styles.active, className)}
      {...rest}
    >
      {children}
    </button>
  );
}
