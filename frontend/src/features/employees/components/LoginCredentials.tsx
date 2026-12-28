import { useState } from 'react';
import { Copy, KeyRound, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { InfoTile } from '@/components/ui/InfoTile';
import { cx } from '@/utils/cx';
import styles from './LoginCredentials.module.scss';

interface LoginCredentialsProps {
  username: string;
  temporaryPassword: string;
  /** Kafelki jeden pod drugim (np. w oknie modalnym) zamiast dwóch kolumn. */
  stacked?: boolean;
}

/**
 * Login i hasło tymczasowe z przyciskiem kopiowania - po dodaniu pracownika i po resecie hasła. Dane są wyłącznie
 * w stanie komponentu nadrzędnego: nie trafiają do adresu, historii, storage ani logów.
 */
export function LoginCredentials({
  username,
  temporaryPassword,
  stacked = false,
}: LoginCredentialsProps) {
  const [copyStatus, setCopyStatus] = useState('');

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(
        `Login: ${username}\nHasło tymczasowe: ${temporaryPassword}`,
      );
      setCopyStatus('Skopiowano.');
    } catch {
      setCopyStatus('Nie udało się skopiować. Zaznacz dane i skopiuj je ręcznie.');
    }
  };

  return (
    <>
      <div className={cx(styles.grid, !stacked && styles.columns)}>
        <InfoTile icon={User} label="Login" value={username} />
        <InfoTile icon={KeyRound} label="Hasło tymczasowe" value={temporaryPassword} />
      </div>
      <div className={styles.copy}>
        <Button variant="ghost" icon={<Copy size={14} />} onClick={() => void copyCredentials()}>
          Kopiuj dane logowania
        </Button>
        <span className={styles.copyStatus} role="status">
          {copyStatus}
        </span>
      </div>
    </>
  );
}
