import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import styles from './SectionCard.module.scss';

interface SectionCardProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
}

/** Obramowana sekcja wewnątrz karty (np. "Dane kontaktowe" w profilu klienta). */
export function SectionCard({ title, icon: Icon, children }: SectionCardProps) {
  return (
    <section className={styles.section}>
      <h2 className={styles.title}>
        {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
        {title}
      </h2>
      {children}
    </section>
  );
}
