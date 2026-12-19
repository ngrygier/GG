import { Mail, Phone, User, UserRound } from 'lucide-react';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { formatPhone } from '@/utils/formatPhone';
import { getContactPerson } from '../format';
import type { Designer } from '../types';
import styles from './DesignerContactSection.module.scss';

/** Sekcja "Dane kontaktowe" w profilu projektanta - telefon, e-mail i osoba kontaktowa studia z `DesignerResponseDTO`. */
export function DesignerContactSection({ designer }: { designer: Designer }) {
  const contactPerson = getContactPerson(designer);

  return (
    <SectionCard title="Dane kontaktowe" icon={User}>
      <div className={styles.grid}>
        <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(designer.phoneNumber)} />
        <InfoTile icon={Mail} label="Adres e-mail" value={designer.email} />
        {contactPerson && (
          <InfoTile icon={UserRound} label="Osoba kontaktowa" value={contactPerson} />
        )}
      </div>
    </SectionCard>
  );
}
