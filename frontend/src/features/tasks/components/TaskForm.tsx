import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/FormField';
import { TASK_LIMITS, validateTaskForm, type SubmitFailure, type TaskFormValues } from '../forms';
import { useEntityForm } from '../hooks/useEntityForm';
import { useEmployeeOptions, useProjectOptions } from '../hooks/useSelectOptions';
import styles from './Form.module.scss';
import { OptionsSelect } from './OptionsSelect';

interface TaskFormProps {
  initialValues: TaskFormValues;
  submitLabel: string;
  /** Nazwy bieżącego pracownika i projektu - widoczne, zanim wczytają się listy. */
  employeeLabel?: string;
  projectLabel?: string;
  onSubmit: (values: TaskFormValues) => Promise<SubmitFailure<TaskFormValues> | undefined>;
  onCancel: () => void;
}

/** Formularz zadania - pola `TaskRequestDTO`. Wspólny dla dodawania i edycji. */
export function TaskForm({
  initialValues,
  submitLabel,
  employeeLabel,
  projectLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const employees = useEmployeeOptions();
  const projects = useProjectOptions();
  const { formRef, formError, isSubmitting, handleSubmit, fieldProps } = useEntityForm({
    initialValues,
    validate: validateTaskForm,
    onSubmit,
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <div className={styles.grid}>
        <div className={styles.fullWidth}>
          <TextField
            label="Nazwa zadania"
            required
            maxLength={TASK_LIMITS.name}
            {...fieldProps('name')}
          />
        </div>
        <div className={styles.fullWidth}>
          <TextAreaField
            label="Opis"
            required
            rows={5}
            maxLength={TASK_LIMITS.description}
            {...fieldProps('description')}
          />
        </div>
        <OptionsSelect
          label="Pracownik"
          required
          emptyLabel="Wybierz pracownika…"
          query={employees}
          currentLabel={employeeLabel}
          {...fieldProps('employeeId')}
        />
        <OptionsSelect
          label="Projekt"
          emptyLabel="Bez projektu"
          query={projects}
          currentLabel={projectLabel}
          {...fieldProps('projectId')}
        />
        <TextField
          label="Termin"
          type="datetime-local"
          max="9999-12-31T23:59"
          {...fieldProps('deadline')}
        />
      </div>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
