import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import styles from './Form.module.scss';

interface OptionsSelectProps {
  label: string;
  name?: string;
  /** Opcja dla pustej wartości, np. "Bez projektu". */
  emptyLabel: string;
  query: Pick<UseQueryResult<SelectOption[]>, 'data' | 'isPending' | 'isError' | 'refetch'>;
  value: string;
  /** Etykieta bieżącej wartości, dopóki lista się nie wczyta. */
  currentLabel?: string;
  onChange: (event: { target: { value: string } }) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

/** Pole wyboru z opcjami z API (pracownicy, projekty). */
export function OptionsSelect({
  emptyLabel,
  query,
  value,
  currentLabel,
  error,
  ...rest
}: OptionsSelectProps) {
  const loaded = query.data ?? [];
  const options: SelectOption[] = [{ value: '', label: emptyLabel }, ...loaded];
  // Bez tej opcji przeglądarka pokazałaby pierwszą jako wybraną, mimo innej wartości (np. z adresu URL).
  if (!options.some((option) => option.value === value)) {
    options.push({ value, label: currentLabel ?? (query.isPending ? 'Ładowanie…' : `#${value}`) });
  }

  return (
    <div>
      <SelectField options={options} value={value} error={error} {...rest} />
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
