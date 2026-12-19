import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getFieldErrors } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { describeAddressError } from '../addressError';
import {
  toAddressRequest,
  validateAddress,
  VALIDATION_SUMMARY,
  type AddressFieldName,
  type AddressFormValues,
  type ClientFormErrors,
} from '../clientForm';
import { useSaveClientAddress } from '../hooks/useSaveClientAddress';
import { AddressInputs } from './AddressInputs';
import styles from './ClientAddressesSection.module.scss';

interface AddressEditorProps {
  clientId: number;
  /** `null` = dodawanie nowego adresu. */
  addressId: number | null;
  title: string;
  initialValues: AddressFormValues;
  onSaved: () => void;
  onCancel: () => void;
  /** Adres lub klient już nie istnieje albo osiągnięto limit - formularz nie ma czego zapisać. */
  onOutdated: (message: string) => void;
}

/**
 * Formularz jednego adresu istniejącego klienta. PUT zastępuje cały adres, dlatego zawsze wysyłane są wszystkie
 * pola razem z nazwą (`label`).
 */
export function AddressEditor({
  clientId,
  addressId,
  title,
  initialValues,
  onSaved,
  onCancel,
  onOutdated,
}: AddressEditorProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ClientFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  /** Zwiększany po nieudanym zapisie - fokus na pierwszym błędnym polu po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const saveMutation = useSaveClientAddress(clientId);
  const isSaving = saveMutation.isPending;

  // Po otwarciu fokus trafia do pierwszego pola, po błędzie - do pierwszego błędnego.
  useEffect(() => {
    const selector = focusRequest === 0 ? 'input' : '[aria-invalid="true"]';
    formRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [focusRequest]);

  const showErrors = (fieldErrors: ClientFormErrors, message: string) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const changeField = (field: AddressFieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors(({ [field]: _cleared, ...rest }) => rest);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }
    const validationErrors = validateAddress(values);
    if (Object.keys(validationErrors).length > 0) {
      showErrors(validationErrors, VALIDATION_SUMMARY);
      return;
    }

    setErrors({});
    setFormError(null);
    try {
      await saveMutation.mutateAsync({ addressId, request: toAddressRequest(values) });
      onSaved();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        showErrors(fieldErrors, VALIDATION_SUMMARY);
        return;
      }
      const { message, outdated } = describeAddressError(error);
      if (outdated) {
        onOutdated(message);
      } else {
        showErrors({}, message);
      }
    }
  };

  return (
    <form
      ref={formRef}
      className={styles.editor}
      aria-label={title}
      onSubmit={handleSubmit}
      noValidate
    >
      <h3 className={styles.name}>{title}</h3>
      {formError && (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      )}
      <AddressInputs
        address={values}
        errors={errors}
        getFieldKey={(field) => field}
        disabled={isSaving}
        onChange={changeField}
      />
      <div className={styles.editorActions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSaving}>
          Anuluj
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Zapisywanie…' : 'Zapisz adres'}
        </Button>
      </div>
    </form>
  );
}
