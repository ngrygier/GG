import { useState, type FormEvent } from 'react';
import { isApiError } from '@/api/ApiError';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SelectField, TextField } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/useToast';
import { formatDate } from '@/utils/format';
import { getStatusLabel, STATUS_OPTIONS } from '../format';
import { useUpdateProjectStatus } from '../hooks/useProjects';
import { INVALID_DATE_MESSAGE, toSubmitFailure, validateDateRange } from '../projectForm';
import type { Project, ProjectStatus } from '../types';
import styles from './ProjectStatusAction.module.scss';

const MAX_DATE = '9999-12-31';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface ProjectStatusActionProps {
  project: Project;
  /** 404 - projekt zniknął: trzeba odświeżyć szczegóły. */
  onGone: () => void;
}

/**
 * Zmiana statusu i opcjonalnie terminu realizacji (`PATCH /api/projects/{id}/status`). Backend przyjmuje
 * dowolne przejście między statusami, więc lista nie jest ograniczana. Puste pole terminu zachowuje obecny
 * termin (backend nie pozwala go tu wyczyścić - służy do tego edycja projektu). Wymaga `PROJECT_UPDATE`.
 */
export function ProjectStatusAction({ project, onGone }: ProjectStatusActionProps) {
  const showToast = useToast();
  const updateStatus = useUpdateProjectStatus();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [endDate, setEndDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  const start = () => {
    setStatus(project.status);
    setEndDate(project.endDate ?? '');
    setDateError(undefined);
    setError(null);
    setOpen(true);
  };

  const close = () => {
    if (!updateStatus.isPending) {
      setOpen(false);
    }
  };

  // Puste pole terminu = obecny termin zostaje (tak działa `PATCH`), więc nie jest zmianą.
  const unchanged = status === project.status && (endDate === '' || endDate === project.endDate);

  const confirm = async (event?: FormEvent) => {
    event?.preventDefault();
    if (updateStatus.isPending || unchanged) {
      return;
    }
    const message =
      endDate && !ISO_DATE.test(endDate)
        ? INVALID_DATE_MESSAGE
        : validateDateRange(project.startDate ?? '', endDate);
    if (message) {
      setDateError(message);
      return;
    }
    setError(null);
    try {
      await updateStatus.mutateAsync({
        id: project.id,
        request: { status, endDate: endDate || null },
      });
      showToast(
        status === project.status
          ? 'Termin realizacji został zmieniony.'
          : `Status projektu zmieniono na „${getStatusLabel(status)}”.`,
      );
      setOpen(false);
    } catch (failure) {
      const { fieldErrors, formError } = toSubmitFailure(failure);
      if (fieldErrors?.endDate) {
        setDateError(fieldErrors.endDate);
      } else {
        setError(formError);
      }
      if (isApiError(failure) && failure.isNotFound) {
        onGone();
      }
    }
  };

  return (
    <>
      <Button variant="dark" onClick={start}>
        Zmień status
      </Button>

      <ConfirmDialog
        open={open}
        title="Zmiana statusu projektu"
        confirmLabel="Zapisz"
        pendingLabel="Zapisywanie…"
        confirmVariant="accent"
        isPending={updateStatus.isPending}
        onConfirm={() => void confirm()}
        onClose={close}
      >
        <form className={styles.form} onSubmit={(event) => void confirm(event)} noValidate>
          <SelectField
            label="Status"
            required
            options={STATUS_OPTIONS}
            value={status}
            disabled={updateStatus.isPending}
            onChange={(event) => setStatus(event.target.value as ProjectStatus)}
          />
          <TextField
            label="Termin realizacji"
            type="date"
            max={MAX_DATE}
            min={project.startDate ?? undefined}
            value={endDate}
            error={dateError}
            disabled={updateStatus.isPending}
            onChange={(event) => {
              setEndDate(event.target.value);
              setDateError(undefined);
            }}
          />
          <p className={styles.hint}>
            {project.startDate ? `Data rozpoczęcia: ${formatDate(project.startDate)}. ` : ''}
            Pozostawienie pustego terminu nie usuwa obecnego - termin można usunąć w edycji
            projektu.
          </p>
          {unchanged && <p className={styles.hint}>Wybierz inny status lub termin, aby zapisać.</p>}
        </form>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
