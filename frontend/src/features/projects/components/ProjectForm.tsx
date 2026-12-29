import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ClipboardList, MapPin, User } from 'lucide-react';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SelectField, TextAreaField, TextField } from '@/components/ui/FormField';
import { SectionCard } from '@/components/ui/SectionCard';
import { VALIDATION_SUMMARY } from '@/utils/validation';
import { STATUS_OPTIONS } from '../format';
import { useProjectClient } from '../hooks/useProjectRelations';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import {
  isFormDirty,
  PROJECT_LIMITS,
  validateProjectForm,
  type ProjectFormErrors,
  type ProjectFormValues,
  type ProjectSubmitFailure,
} from '../projectForm';
import type { Project } from '../types';
import { ClientSelect } from './ClientSelect';
import { Notice } from './Notice';
import styles from './ProjectForm.module.scss';

const MAX_DATE = '9999-12-31';

/** Klient bez możliwości zmiany - użytkownik bez `CLIENT_READ` nie może pobrać listy klientów. */
function LockedClient({ clientId }: { clientId: number }) {
  return (
    <div className={styles.readonlyField}>
      <span className={styles.readonlyLabel}>Klient</span>
      <span className={styles.readonlyValue}>Klient #{clientId}</span>
      <p className={styles.hint}>
        Nie masz uprawnień do listy klientów, więc klient projektu pozostanie bez zmian.
      </p>
    </div>
  );
}

/** Aktualnie wybrany klient - nazwa i kontakt, żeby było widać, kogo dotyczy projekt. */
function SelectedClient({ clientId }: { clientId: number }) {
  const { data, isPending, isError } = useProjectClient(clientId, true);
  if (isPending) {
    return <p className={styles.hint}>Ładowanie danych klienta…</p>;
  }
  if (isError || !data) {
    return null;
  }
  return (
    <div className={styles.clientCard}>
      <span className={styles.clientName}>{data.displayName}</span>
      <span className={styles.clientContact}>
        {[data.email, data.phoneNumber].filter(Boolean).join(' · ')}
      </span>
      {!data.active && <span className={styles.clientInactive}>Klient nieaktywny</span>}
    </div>
  );
}

interface ProjectFormProps {
  project: Project;
  initialValues: ProjectFormValues;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: ProjectFormValues) => Promise<ProjectSubmitFailure | undefined>;
  /** Powrót bez zapisu - przy niezapisanych zmianach użytkownik potwierdza ich odrzucenie. */
  onCancel: () => void;
}

/**
 * Formularz edycji projektu - wszystkie pola `ProjectUpdateRequestDTO` (`PUT` zastępuje cały stan projektu).
 * Niezapisane zmiany są chronione przed przypadkowym opuszczeniem strony.
 */
export function ProjectForm({ project, initialValues, onSubmit, onCancel }: ProjectFormProps) {
  const { session } = useAuth();
  const canChooseClient = hasPermission(session, Permissions.CLIENT_READ);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu na pierwszy błąd - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  const dirty = isFormDirty(values, initialValues);
  const { blocker, allowNavigation } = useUnsavedChangesGuard(dirty);

  useEffect(() => {
    if (focusRequest === 0) {
      return;
    }
    const invalidField = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalidField) {
      invalidField.focus();
    } else {
      formErrorRef.current?.scrollIntoView({ block: 'center' });
    }
  }, [focusRequest]);

  const fail = ({ fieldErrors = {}, formError: message }: ProjectSubmitFailure) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateProjectForm(values);
    if (Object.keys(validationErrors).length > 0) {
      fail({ fieldErrors: validationErrors, formError: VALIDATION_SUMMARY });
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    allowNavigation();
    const failure = await onSubmit(values);
    if (failure) {
      allowNavigation(false);
      setIsSubmitting(false);
      fail(failure);
    }
  };

  const fieldProps = (field: keyof ProjectFormValues) => ({
    name: field,
    value: values[field],
    error: errors[field],
    disabled: isSubmitting,
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    },
  });

  const statusOptions =
    values.status === ''
      ? [{ value: '', label: 'Wybierz status…' }, ...STATUS_OPTIONS]
      : STATUS_OPTIONS;
  const clientChanged = values.clientId !== initialValues.clientId;
  const selectedClientId = Number(values.clientId);

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p ref={formErrorRef} className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <SectionCard title="Informacje podstawowe" icon={ClipboardList}>
        <div className={styles.grid}>
          <div className={styles.wide}>
            <TextField
              label="Nazwa projektu (zamówienie)"
              required
              maxLength={PROJECT_LIMITS.projectName}
              autoComplete="off"
              {...fieldProps('projectName')}
            />
          </div>
          <div className={styles.wide}>
            <TextAreaField
              label="Opis"
              rows={4}
              placeholder="Zakres prac, materiał, uwagi do realizacji…"
              {...fieldProps('description')}
            />
          </div>
          <SelectField label="Status" required options={statusOptions} {...fieldProps('status')} />
          <div className={styles.dates}>
            <TextField
              label="Data rozpoczęcia"
              type="date"
              max={MAX_DATE}
              {...fieldProps('startDate')}
            />
            <TextField
              label="Termin realizacji"
              type="date"
              max={MAX_DATE}
              min={values.startDate || undefined}
              {...fieldProps('endDate')}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Klient" icon={User}>
        <div className={styles.grid}>
          {canChooseClient ? (
            <div>
              <ClientSelect {...fieldProps('clientId')} />
              {values.clientId !== '' && selectedClientId > 0 && (
                <SelectedClient clientId={selectedClientId} />
              )}
            </div>
          ) : (
            <LockedClient clientId={project.clientId} />
          )}
          {clientChanged && (
            <Notice>
              Zmiana klienta przeniesie projekt do innego klienta. Powiązana umowa i oferta nie
              zostaną zmienione - sprawdź, czy należą do tego samego klienta.
            </Notice>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Adres realizacji" icon={MapPin}>
        <div className={styles.addressGrid}>
          <div className={styles.street}>
            <TextField
              label="Ulica"
              required
              maxLength={PROJECT_LIMITS.installationStreet}
              autoComplete="off"
              {...fieldProps('installationStreet')}
            />
          </div>
          <TextField
            label="Nr budynku"
            required
            maxLength={PROJECT_LIMITS.installationBuildingNumber}
            autoComplete="off"
            {...fieldProps('installationBuildingNumber')}
          />
          <TextField
            label="Nr lokalu"
            maxLength={PROJECT_LIMITS.installationApartmentNumber}
            autoComplete="off"
            {...fieldProps('installationApartmentNumber')}
          />
          <TextField
            label="Kod pocztowy"
            required
            maxLength={PROJECT_LIMITS.installationPostalCode}
            placeholder="00-000"
            autoComplete="off"
            {...fieldProps('installationPostalCode')}
          />
          <div className={styles.city}>
            <TextField
              label="Miasto"
              required
              maxLength={PROJECT_LIMITS.installationCity}
              autoComplete="off"
              {...fieldProps('installationCity')}
            />
          </div>
        </div>
      </SectionCard>

      {project.offerId !== null && (
        <Notice>Powiązanej oferty nie można zmienić w edycji projektu.</Notice>
      )}

      <div className={styles.actions}>
        {dirty && <span className={styles.dirty}>Masz niezapisane zmiany</span>}
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie…' : 'Zapisz zmiany'}
        </Button>
      </div>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Opuścić stronę bez zapisywania?"
        confirmLabel="Odrzuć zmiany"
        pendingLabel="Opuszczanie…"
        cancelLabel="Zostań na stronie"
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      >
        <p>Wprowadzone zmiany w projekcie nie zostały zapisane i zostaną utracone.</p>
      </ConfirmDialog>
    </form>
  );
}
