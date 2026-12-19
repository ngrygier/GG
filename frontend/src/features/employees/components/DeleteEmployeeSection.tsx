import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { describeDeleteEmployeeError, type DeleteEmployeeErrorInfo } from '../deleteEmployeeError';
import { getEmployeeName } from '../format';
import { useDeleteEmployee } from '../hooks/useDeleteEmployee';
import type { Employee } from '../types';
import styles from './DeleteEmployeeSection.module.scss';

interface DeleteEmployeeSectionProps {
  employee: Employee;
  /** Po usunięciu albo gdy pracownik okazał się już usunięty (404) - powrót do listy. */
  onDeleted: () => void;
}

/**
 * Usuwanie pracownika razem z kontem - dostępne wyłącznie w edycji. Potwierdzenie w oknie modalnym; błędy pokazuje
 * to samo okno.
 */
export function DeleteEmployeeSection({ employee, onDeleted }: DeleteEmployeeSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorInfo, setErrorInfo] = useState<DeleteEmployeeErrorInfo | null>(null);
  const deleteEmployeeMutation = useDeleteEmployee();
  const headingId = useId();
  const blocked = errorInfo?.blocked ?? false;

  const closeDialog = () => {
    if (errorInfo?.gone) {
      onDeleted();
      return;
    }
    setDialogOpen(false);
    setErrorInfo(null);
  };

  const confirmDelete = async () => {
    setErrorInfo(null);
    try {
      await deleteEmployeeMutation.mutateAsync(employee.id);
      onDeleted();
    } catch (error) {
      setErrorInfo(describeDeleteEmployeeError(error));
    }
  };

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className={styles.title}>
          Usuń pracownika
        </h2>
        <p className={styles.description}>
          Usunięcie jest nieodwracalne. Razem z profilem zostanie trwale usunięte konto pracownika w
          systemie.
        </p>
      </div>
      <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setDialogOpen(true)}>
        Usuń pracownika
      </Button>

      <ConfirmDialog
        open={dialogOpen}
        title={blocked ? 'Nie można usunąć pracownika' : 'Usunąć pracownika?'}
        confirmLabel="Usuń pracownika"
        pendingLabel="Usuwanie…"
        isPending={deleteEmployeeMutation.isPending}
        hideConfirm={blocked}
        onConfirm={() => void confirmDelete()}
        onClose={closeDialog}
      >
        {!blocked && (
          <p>
            Profil i konto w systemie (<strong>{getEmployeeName(employee)}</strong>) zostaną trwale
            usunięte. Przypisane zadania i utworzone oferty pozostaną, ale bez wskazanej osoby. Tej
            operacji nie można cofnąć.
          </p>
        )}
        {errorInfo && (
          <p className={styles.error} role="alert">
            {errorInfo.message}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
