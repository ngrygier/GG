import { useEffect, useRef, useState, type FormEvent } from 'react';
import { VALIDATION_SUMMARY, type FormErrors, type SubmitFailure } from '../forms';

interface EntityFormOptions<T> {
  initialValues: T;
  validate: (values: T) => FormErrors<T>;
  /** Zapis. Zwraca wynik tylko przy niepowodzeniu; po sukcesie strona przechodzi dalej. */
  onSubmit: (values: T) => Promise<SubmitFailure<T> | undefined>;
}

/**
 * Częściowo wpisana data (np. bez godziny) ma w przeglądarce pustą wartość - bez tego sprawdzenia
 * zostałaby po cichu zapisana jako brak daty.
 */
function findIncompleteInputs<T>(form: HTMLFormElement): FormErrors<T> {
  return Object.fromEntries(
    [...form.querySelectorAll('input')]
      .filter((input) => input.validity.badInput)
      .map((input) => [input.name, 'Uzupełnij datę i godzinę albo wyczyść pole.']),
  ) as FormErrors<T>;
}

/** Stan formularza: wartości tekstowe, błędy pól, zapis i fokus na pierwszym błędnym polu. */
export function useEntityForm<T extends Record<keyof T, string>>({
  initialValues,
  validate,
  onSubmit,
}: EntityFormOptions<T>) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Licznik żądań przeniesienia fokusu - obsługiwany po wyrenderowaniu błędów. */
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (focusRequest === 0) {
      return;
    }
    const invalidField = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalidField) {
      invalidField.focus();
    } else {
      formRef.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center' });
    }
  }, [focusRequest]);

  const fail = ({ fieldErrors = {}, formError: message }: SubmitFailure<T>) => {
    setErrors(fieldErrors);
    setFormError(message);
    setFocusRequest((count) => count + 1);
  };

  const setField = (field: keyof T, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = {
      ...validate(values),
      ...findIncompleteInputs<T>(event.currentTarget),
    };
    if (Object.keys(validationErrors).length > 0) {
      fail({ fieldErrors: validationErrors, formError: VALIDATION_SUMMARY });
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);
    const failure = await onSubmit(values);
    if (failure) {
      setIsSubmitting(false);
      fail(failure);
    }
  };

  /** Wspólne właściwości pola formularza. */
  const fieldProps = (field: keyof T & string) => ({
    name: field,
    value: values[field] as string,
    error: errors[field],
    disabled: isSubmitting,
    onChange: (event: { target: { value: string } }) => setField(field, event.target.value),
  });

  return { formRef, formError, isSubmitting, handleSubmit, fieldProps };
}
