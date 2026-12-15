import { Mail, Phone, User } from 'lucide-react';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { formatPhone } from '@/utils/formatPhone';
import type { Designer } from '../types';
import styles from './DesignerContactSection.module.scss';

/** Sekcja "Dane kontaktowe" w profilu projektanta - telefon i e-mail z `DesignerResponseDTO`. */
export function DesignerContactSection({ designer }: { designer: Designer }) {
  return (
    <SectionCard title="Dane kontaktowe" icon={User}>
      <div className={styles.grid}>
        <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(designer.phoneNumber)} />
        <InfoTile icon={Mail} label="Adres e-mail" value={designer.email} />
      </div>
    </SectionCard>
  );
}
