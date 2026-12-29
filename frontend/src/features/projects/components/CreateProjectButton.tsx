import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import styles from './CreateProjectButton.module.scss';

/**
 * Przycisk "Utwórz" z projektu graficznego. Backend nie udostępnia jeszcze tworzenia projektu
 * (`POST /api/projects`), więc przycisk niczego nie zapisuje - wyjaśnia, jak projekt będzie powstawał
 * i że operacja czeka na wdrożenie.
 */
export function CreateProjectButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        icon={<Plus size={14} strokeWidth={2.25} />}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Utwórz
      </Button>

      <ConfirmDialog
        open={open}
        title="Tworzenie projektu jest jeszcze niedostępne"
        confirmLabel=""
        pendingLabel=""
        hideConfirm
        onConfirm={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <p>
          Projekt będzie tworzony na podstawie <strong>podpisanej umowy</strong>: przejmie z niej
          klienta i ofertę, otrzyma status „Oczekujące”, a jedna umowa będzie mogła mieć najwyżej
          jeden projekt.
        </p>
        <p className={styles.note}>
          System nie udostępnia jeszcze tej operacji. Przycisk zacznie działać po jej wdrożeniu.
        </p>
      </ConfirmDialog>
    </>
  );
}
