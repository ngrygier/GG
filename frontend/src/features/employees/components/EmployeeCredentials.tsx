import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/SectionCard';
import type { EmployeeCreated } from '../types';
import { LoginCredentials } from './LoginCredentials';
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
  return (
    <div className={styles.content}>
      <SectionCard title="Dane logowania" icon={KeyRound}>
        <p className={styles.text}>
          Przekaż te dane pracownikowi. <strong>Hasło jest widoczne tylko teraz</strong> i nie da
          się go później odczytać. Przy pierwszym logowaniu trzeba je zmienić.
        </p>
        <LoginCredentials
          username={created.username}
          temporaryPassword={created.temporaryPassword}
        />
      </SectionCard>

      <div className={styles.actions}>
        <Button onClick={onContinue}>Przejdź do profilu</Button>
      </div>
    </div>
  );
}
