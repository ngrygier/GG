import { Briefcase, CalendarClock, CalendarDays, IdCard, Phone, User } from 'lucide-react';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { formatDate, formatPhone } from '@/utils/format';
import { getPositionLabel } from '../format';
import type { Employee } from '../types';
import styles from './EmployeeDetails.module.scss';

/** Dane pracownika - wyłącznie pola z `EmployeeResponseDTO` (backend nie zwraca e-maila ani loginu). */
export function EmployeeDetails({ employee }: { employee: Employee }) {
  return (
    <>
      <SectionCard title="Dane kontaktowe" icon={User}>
        <div className={styles.grid}>
          <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(employee.phoneNumber)} />
        </div>
      </SectionCard>

      <SectionCard title="Zatrudnienie" icon={Briefcase}>
        <div className={styles.grid}>
          <InfoTile icon={IdCard} label="Stanowisko" value={getPositionLabel(employee.position)} />
          <InfoTile
            icon={CalendarDays}
            label="Data zatrudnienia"
            value={formatDate(employee.hireDate)}
          />
          <InfoTile
            icon={CalendarClock}
            label="Data zakończenia umowy"
            value={
              employee.contractExpireDate
                ? formatDate(employee.contractExpireDate)
                : 'Nie określono'
            }
          />
        </div>
      </SectionCard>
    </>
  );
}
