import { useId, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionCard } from '@/components/ui/SectionCard';
import { getEmployeeName } from '../format';
import { useResetEmployeePassword } from '../hooks/useResetEmployeePassword';
import { describeResetPasswordError, type ResetPasswordErrorInfo } from '../resetPasswordError';
import type { Employee, EmployeePasswordReset } from '../types';
import { LoginCredentials } from './LoginCredentials';
import styles from './SystemAccessSection.module.scss';

interface SystemAccessSectionProps {
  employee: Employee;
  /** Konto zalogowanego użytkownika - backend nie pozwala zresetować własnego hasła (409). */
  isOwnAccount: boolean;
}

/**
 * Dostęp pracownika do systemu - reset hasła przez administratora (`POST /api/employees/{id}/reset-password`).
 * Działa niezależnie od zapisu formularza. Nowe hasło tymczasowe jest widoczne wyłącznie w oknie po resecie
 * i znika po jego zamknięciu albo opuszczeniu strony.
 */
export function SystemAccessSection({ employee, isOwnAccount }: SystemAccessSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [result, setResult] = useState<EmployeePasswordReset | null>(null);
  const [errorInfo, setErrorInfo] = useState<ResetPasswordErrorInfo | null>(null);
  const resetPasswordMutation = useResetEmployeePassword();
  const hintId = useId();
  const hasAccount = employee.userId !== null && employee.userId !== undefined;
  const blocked = errorInfo?.blocked ?? false;
  const employeeName = getEmployeeName(employee);

  const closeDialog = () => {
    setDialogOpen(false);
    // Hasło tymczasowe nie może zostać w stanie ani w cache mutacji po zamknięciu okna.
    setResult(null);
    setErrorInfo(null);
    resetPasswordMutation.reset();
  };

  const confirmReset = async () => {
    setErrorInfo(null);
    try {
      setResult(await resetPasswordMutation.mutateAsync(employee.id));
    } catch (error) {
      setErrorInfo(describeResetPasswordError(error));
    }
  };

  const dialogTitle = result
    ? 'Hasło zostało zresetowane'
    : blocked
      ? 'Nie można zresetować hasła'
      : 'Wymusić reset hasła?';

  const hint = !hasAccount
    ? 'Pracownik nie ma konta w systemie, więc nie można zresetować hasła.'
    : isOwnAccount
      ? 'To Twoje konto - własne hasło zmienisz w module Ustawienia.'
      : null;

  return (
    <SectionCard title="Dostęp do systemu" icon={ShieldCheck}>
      <p className={styles.description}>Zarządzanie dostępem pracownika do systemu CRM</p>

      <div className={styles.row}>
        <div className={styles.text}>
          <h3 className={styles.heading}>Resetowanie hasła</h3>
          <p className={styles.hint}>
            Wygeneruj nowe hasło tymczasowe dla tego użytkownika. Przy następnym logowaniu pracownik
            będzie musiał ustawić własne hasło.
          </p>
          {hint && (
            <p id={hintId} className={styles.hint}>
              {hint}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          icon={<KeyRound size={14} />}
          disabled={hint !== null}
          aria-describedby={hint ? hintId : undefined}
          onClick={() => setDialogOpen(true)}
        >
          Wymuś reset hasła
        </Button>
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title={dialogTitle}
        confirmLabel="Wymuś reset hasła"
        pendingLabel="Resetowanie…"
        isPending={resetPasswordMutation.isPending}
        hideConfirm={result !== null || blocked}
        onConfirm={() => void confirmReset()}
        onClose={closeDialog}
      >
        {result ? (
          <>
            <p>
              Przekaż te dane pracownikowi <strong>{employeeName}</strong>.{' '}
              <strong>Hasło jest widoczne tylko teraz</strong> i nie da się go później odczytać.
              Przy następnym logowaniu pracownik będzie musiał ustawić własne hasło.
            </p>
            <LoginCredentials
              username={result.username}
              temporaryPassword={result.temporaryPassword}
              stacked
            />
          </>
        ) : (
          !blocked && (
            <p className={styles.dialogText}>
              Pracownik <strong>{employeeName}</strong> otrzyma nowe hasło tymczasowe, a
              dotychczasowe hasło przestanie działać. Przy następnym logowaniu będzie musiał ustawić
              własne hasło. Dane pracownika nie zostaną zmienione.
            </p>
          )
        )}
        {errorInfo && (
          <p className={styles.error} role="alert">
            {errorInfo.message}
          </p>
        )}
      </ConfirmDialog>
    </SectionCard>
  );
}
