import { useRef, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import styles from './Form.module.scss';

interface MultiOptionsSelectProps {
  label: string;
  name?: string;
  /** Pierwsza opcja listy, np. "Dodaj pracownika…". */
  emptyLabel: string;
  query: Pick<UseQueryResult<SelectOption[]>, 'data' | 'isPending' | 'isError' | 'refetch'>;
  values: readonly string[];
  /** Etykiety bieżących wartości, dopóki lista się nie wczyta (albo gdy jej nie zawiera). */
  currentLabels?: Readonly<Record<string, string>>;
  onChange: (values: readonly string[]) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * Wybór wielu wartości z opcjami z API. Wybrane są widoczne pod listą i każdą można usunąć; lista zawiera tylko
 * opcje, których jeszcze nie wybrano.
 *
 * Wybór myszą dodaje wartość od razu. Strzałki na zamkniętej liście też zmieniają jej wartość, więc wybór
 * klawiaturą tylko zaznacza opcję - dodaje ją Enter albo przycisk "Dodaj".
 */
export function MultiOptionsSelect({
  emptyLabel,
  query,
  values,
  currentLabels,
  onChange,
  error,
  disabled,
  ...rest
}: MultiOptionsSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  /** Czy bieżąca zmiana wartości listy pochodzi z myszy (lista otwarta kliknięciem). */
  const pointerRef = useRef(false);
  const [pending, setPending] = useState('');
  const loaded = query.data ?? [];
  const available = loaded.filter((option) => !values.includes(option.value));
  const options: SelectOption[] = [{ value: '', label: emptyLabel }, ...available];

  const labelOf = (value: string) =>
    loaded.find((option) => option.value === value)?.label ??
    currentLabels?.[value] ??
    (query.isPending ? 'Ładowanie…' : `#${value}`);

  const focusSelect = () => containerRef.current?.querySelector('select')?.focus();

  const add = (value: string) => {
    setPending('');
    if (value !== '' && !values.includes(value)) {
      onChange([...values, value]);
    }
  };

  const handleChange = (value: string) => {
    if (pointerRef.current) {
      pointerRef.current = false;
      add(value);
    } else {
      setPending(value);
    }
  };

  /** Usunięty przycisk znika - fokus wraca do listy, zamiast przepaść. */
  const remove = (value: string) => {
    onChange(values.filter((item) => item !== value));
    focusSelect();
  };

  return (
    <div ref={containerRef}>
      <div className={styles.picker}>
        <div className={styles.pickerField}>
          <SelectField
            options={options}
            value={pending}
            error={error}
            disabled={disabled}
            onMouseDown={() => {
              pointerRef.current = true;
            }}
            onKeyDown={(event) => {
              pointerRef.current = false;
              if (event.key === 'Enter' && pending !== '') {
                event.preventDefault();
                add(pending);
              }
            }}
            onChange={(event) => handleChange(event.target.value)}
            {...rest}
          />
        </div>
        <Button
          variant="ghost"
          className={styles.pickerAdd}
          icon={<Plus size={14} />}
          disabled={disabled || pending === ''}
          onClick={() => {
            add(pending);
            focusSelect();
          }}
        >
          Dodaj
        </Button>
      </div>
      {values.length > 0 && (
        <ul className={styles.chips} aria-label={`Wybrane: ${rest.label}`}>
          {values.map((value) => {
            const label = labelOf(value);
            return (
              <li key={value} className={styles.chip}>
                <span className={styles.chipLabel}>{label}</span>
                <button
                  type="button"
                  className={styles.chipRemove}
                  aria-label={`Usuń: ${label}`}
                  title="Usuń"
                  disabled={disabled}
                  onClick={() => remove(value)}
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {query.isError && (
        <p className={styles.loadError} role="alert">
          Nie udało się pobrać listy.
          <Button variant="ghost" onClick={() => void query.refetch()}>
            Spróbuj ponownie
          </Button>
        </p>
      )}
    </div>
  );
}
