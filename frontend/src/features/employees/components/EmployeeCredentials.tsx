import { useState } from 'react';
import { Copy, KeyRound, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import type { EmployeeCreated } from '../types';
import styles from './EmployeeCredentials.module.scss';

interface EmployeeCredentialsProps {
  created: EmployeeCreated;
  onContinue: () => void;
}

/**
 * Login i hasło tymczasowe nowego konta. Backend zwraca hasło tylko raz (w bazie jest hash), dlatego pokazujemy je
 * przed przejściem do profilu. Dane są wyłącznie w stanie strony - nie trafiają do adresu ani historii.
 */
export function EmployeeCredentials({ created, onContinue }: EmployeeCredentialsProps) {
  const [copyStatus, setCopyStatus] = useState('');

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(
        `Login: ${created.username}\nHasło tymczasowe: ${created.temporaryPassword}`,
      );
      setCopyStatus('Skopiowano.');
    } catch {
      setCopyStatus('Nie udało się skopiować. Zaznacz dane i skopiuj je ręcznie.');
    }
  };

  return (
    <div className={styles.content}>
      <SectionCard title="Dane logowania" icon={KeyRound}>
        <p className={styles.text}>
          Przekaż te dane pracownikowi. <strong>Hasło jest widoczne tylko teraz</strong> i nie da
          się go później odczytać. Przy pierwszym logowaniu trzeba je zmienić.
        </p>
        <div className={styles.grid}>
          <InfoTile icon={User} label="Login" value={created.username} />
          <InfoTile icon={KeyRound} label="Hasło tymczasowe" value={created.temporaryPassword} />
        </div>
        <div className={styles.copy}>
          <Button variant="ghost" icon={<Copy size={14} />} onClick={() => void copyCredentials()}>
            Kopiuj dane logowania
          </Button>
          <span className={styles.copyStatus} role="status">
            {copyStatus}
          </span>
        </div>
      </SectionCard>

      <div className={styles.actions}>
        <Button onClick={onContinue}>Przejdź do profilu</Button>
      </div>
    </div>
  );
}
