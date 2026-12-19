import { Mail, Map as MapIcon, MapPin, Phone, User, UserRound } from 'lucide-react';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { formatPhone } from '@/utils/format';
import {
  formatCity,
  formatStreet,
  getAddressTitle,
  getContactPerson,
} from '../format';
import type { Client } from '../types';
import styles from './ClientContactSection.module.scss';

/**
 * Sekcja "Dane kontaktowe" z projektu Figmy. Wyłącznie dane z `ClientResponseDTO`:
 * telefon, e-mail, wszystkie adresy (każdy jako para Adres / Miejscowość) i osoba kontaktowa firmy.
 */
export function ClientContactSection({ client }: { client: Client }) {
  const contactPerson = getContactPerson(client);
  const numbered = client.addresses.length > 1;

  return (
    <SectionCard title="Dane kontaktowe" icon={User}>
      <div className={styles.grid}>
        <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(client.phoneNumber)} />
        <InfoTile icon={Mail} label="Adres e-mail" value={client.email} />

        {client.addresses.length === 0 ? (
          <InfoTile icon={MapPin} label="Adres" value="Nie podano" />
        ) : (
          client.addresses.map((address, index) => {
            const suffix = numbered ? ` ${index + 1}` : '';
            return (
              <div key={address.id} className={styles.pair}>
                <InfoTile
                  icon={MapPin}
                  label={getAddressTitle(client.addresses, index)}
                  value={formatStreet(address)}
                />
                <InfoTile
                  icon={MapIcon}
                  label={`Miejscowość${suffix}`}
                  value={formatCity(address)}
                />
              </div>
            );
          })
        )}

        {contactPerson && (
          <InfoTile icon={UserRound} label="Osoba kontaktowa" value={contactPerson} />
        )}
      </div>
    </SectionCard>
  );
}
