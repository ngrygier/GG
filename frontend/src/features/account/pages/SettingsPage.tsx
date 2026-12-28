import { KeyRound } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { SectionCard } from '@/components/ui/SectionCard';
import { useToast } from '@/components/ui/useToast';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import styles from './SettingsPage.module.scss';

/** Ustawienia konta zalogowanego użytkownika. Zmiana hasła jest dostępna zawsze, dla każdego konta. */
export function SettingsPage() {
  const showToast = useToast();

  return (
    <Card grow className={styles.card}>
      <header className={styles.header}>
        <h1 className={styles.title}>Ustawienia</h1>
        <p className={styles.meta}>Ustawienia Twojego konta w systemie CRM</p>
      </header>

      <SectionCard title="Zmiana hasła" icon={KeyRound}>
        <p className={styles.description}>
          Aby ustawić nowe hasło, podaj obecne hasło. Po zmianie pozostaniesz zalogowany.
        </p>
        <ChangePasswordForm
          currentPasswordLabel="Aktualne hasło"
          submitLabel="Zmień hasło"
          onSuccess={() => showToast('Hasło zostało zmienione.')}
        />
      </SectionCard>
    </Card>
  );
}
