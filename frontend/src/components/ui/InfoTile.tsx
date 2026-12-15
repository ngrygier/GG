import type { LucideIcon } from 'lucide-react';
import styles from './InfoTile.module.scss';

interface InfoTileProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

/** Kafelek danych: ikona, opis i wartość (np. "Numer telefonu" / "500 123 456"). */
export function InfoTile({ icon: Icon, label, value }: InfoTileProps) {
  return (
    <div className={styles.tile}>
      <Icon className={styles.icon} size={16} strokeWidth={1.75} aria-hidden="true" />
      <dl className={styles.content}>
        <dt className={styles.label}>{label}</dt>
        <dd className={styles.value}>{value}</dd>
      </dl>
    </div>
  );
}
