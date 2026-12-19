import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/FormField';
import {
  ANNOUNCEMENT_LIMITS,
  validateAnnouncementForm,
  type AnnouncementFormValues,
  type SubmitFailure,
} from '../forms';
import { useEntityForm } from '../hooks/useEntityForm';
import styles from './Form.module.scss';

interface AnnouncementFormProps {
  initialValues: AnnouncementFormValues;
  /** Data publikacji edytowanego ogłoszenia; `null` dla nowego. */
  publishedAt: string | null;
  submitLabel: string;
  onSubmit: (
    values: AnnouncementFormValues,
  ) => Promise<SubmitFailure<AnnouncementFormValues> | undefined>;
  onCancel: () => void;
}

/** Formularz ogłoszenia - pola `AnnouncementRequestDTO`. Wspólny dla dodawania i edycji. */
export function AnnouncementForm({
  initialValues,
  publishedAt,
  submitLabel,
  onSubmit,
  onCancel,
}: AnnouncementFormProps) {
  const { formRef, formError, isSubmitting, handleSubmit, fieldProps } = useEntityForm({
    initialValues,
    validate: (values: AnnouncementFormValues) => validateAnnouncementForm(values, publishedAt),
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
            label="Tytuł"
            required
            maxLength={ANNOUNCEMENT_LIMITS.title}
            {...fieldProps('title')}
          />
        </div>
        <div className={styles.fullWidth}>
          <TextAreaField
            label="Treść"
            required
            rows={8}
            maxLength={ANNOUNCEMENT_LIMITS.content}
            {...fieldProps('content')}
          />
        </div>
        <div>
          <TextField
            label="Data wygaśnięcia"
            type="datetime-local"
            max="9999-12-31T23:59"
            {...fieldProps('expiresAt')}
          />
          <p className={styles.hint}>
            Opcjonalna. Po tym terminie ogłoszenie widzi tylko osoba zarządzająca ogłoszeniami.
          </p>
        </div>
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
