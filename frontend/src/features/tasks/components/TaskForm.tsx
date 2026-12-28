import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/FormField';
import {
  TASK_LIMITS,
  validateMyTaskForm,
  validateTaskForm,
  type SubmitFailure,
  type TaskFormValues,
} from '../forms';
import { getPersonName } from '../format';
import { useEntityForm } from '../hooks/useEntityForm';
import { useEmployeeOptions, useProjectOptions } from '../hooks/useSelectOptions';
import type { PersonRef } from '../types';
import styles from './Form.module.scss';
import { MultiOptionsSelect } from './MultiOptionsSelect';
import { OptionsSelect } from './OptionsSelect';

interface TaskFormProps {
  initialValues: TaskFormValues;
  submitLabel: string;
  /** Bieżący przypisani pracownicy i nazwa projektu - widoczne, zanim wczytają się listy. */
  currentEmployees?: readonly PersonRef[];
  projectLabel?: string;
  /**
   * `false` - formularz własnego zadania (`MyTaskRequestDTO`): bez wyboru pracowników, przypisanego ustala
   * serwer. Domyślnie `true`.
   */
  withEmployees?: boolean;
  onSubmit: (values: TaskFormValues) => Promise<SubmitFailure<TaskFormValues> | undefined>;
  onCancel: () => void;
}

/** Formularz zadania - pola `TaskRequestDTO` (albo `MyTaskRequestDTO`). Wspólny dla dodawania i edycji. */
export function TaskForm({
  initialValues,
  submitLabel,
  currentEmployees,
  projectLabel,
  withEmployees = true,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const employees = useEmployeeOptions(withEmployees);
  const projects = useProjectOptions();
  const employeeLabels = Object.fromEntries(
    (currentEmployees ?? []).map((employee) => [String(employee.id), getPersonName(employee)]),
  );
  const { formRef, formError, isSubmitting, handleSubmit, fieldProps, listFieldProps } =
    useEntityForm({
      initialValues,
      validate: withEmployees ? validateTaskForm : validateMyTaskForm,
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
        {withEmployees && (
          <div className={styles.fullWidth}>
            <MultiOptionsSelect
              label="Pracownicy"
              required
              emptyLabel="Dodaj pracownika…"
              query={employees}
              currentLabels={employeeLabels}
              {...listFieldProps('employeeIds')}
            />
          </div>
        )}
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
