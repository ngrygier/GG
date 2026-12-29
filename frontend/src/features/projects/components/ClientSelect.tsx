import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import { toClientOptions } from '../format';
import { useClientDirectory } from '../hooks/useProjectRelations';
import styles from './ClientSelect.module.scss';

interface ClientSelectProps {
  name?: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  error?: string;
  disabled?: boolean;
}

/** Wybór klienta projektu z listy pobranej z API (`CLIENT_READ`). Nieaktywni klienci są oznaczeni. */
export function ClientSelect({ value, ...rest }: ClientSelectProps) {
  const clients = useClientDirectory(true);
  const options: SelectOption[] = [
    { value: '', label: 'Wybierz klienta…' },
    ...(clients.data ? toClientOptions(clients.data) : []),
  ];
  // Bez tej opcji przeglądarka pokazałaby pierwszą jako wybraną, mimo innej wartości.
  if (!options.some((option) => option.value === value)) {
    options.push({ value, label: clients.isPending ? 'Ładowanie…' : `Klient #${value}` });
  }

  return (
    <div>
      <SelectField label="Klient" required options={options} value={value} {...rest} />
      {clients.isError && (
        <div className={styles.loadError} role="alert">
          Nie udało się pobrać listy klientów.
          <Button variant="ghost" onClick={() => void clients.refetch()}>
            Spróbuj ponownie
          </Button>
        </div>
      )}
    </div>
  );
}
