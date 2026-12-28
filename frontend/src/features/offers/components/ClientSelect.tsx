import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import { useClientOptions } from '../hooks/useOfferRelations';
import styles from './ClientSelect.module.scss';

interface ClientSelectProps {
  /** Opcja dla pustej wartości, np. "Wszyscy". */
  emptyLabel: string;
  name?: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

/** Wybór klienta z listy pobranej z API. */
export function ClientSelect({ emptyLabel, value, ...rest }: ClientSelectProps) {
  const clients = useClientOptions();
  const options: SelectOption[] = [{ value: '', label: emptyLabel }, ...(clients.data ?? [])];
  // Bez tej opcji przeglądarka pokazałaby pierwszą jako wybraną, mimo innej wartości (np. z adresu URL).
  if (!options.some((option) => option.value === value)) {
    options.push({ value, label: clients.isPending ? 'Ładowanie…' : `Klient #${value}` });
  }

  return (
    <div>
      <SelectField label="Klient" options={options} value={value} {...rest} />
      {clients.isError && (
        <div className={styles.loadError} role="alert">
          Nie udało się pobrać listy klientów.
          <Button variant="ghost" onClick={() => void clients.refetch()}>
            Spróbuj ponownie
          </Button>
        </div>
      )}
      {rest.required && clients.data?.length === 0 && (
        <p className={styles.hint}>W systemie nie ma jeszcze klientów. Najpierw dodaj klienta.</p>
      )}
    </div>
  );
}
