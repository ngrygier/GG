import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import { useClientOptions } from '../hooks/useContractRelations';
import styles from './ClientSelect.module.scss';

interface ClientSelectProps {
  name?: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  error?: string;
  disabled?: boolean;
}

/** Wybór klienta z listy pobranej z API (`CLIENT_READ`) - tylko dla umowy, która nie pochodzi z oferty. */
export function ClientSelect({ value, ...rest }: ClientSelectProps) {
  const clients = useClientOptions(true);
  const options: SelectOption[] = [
    { value: '', label: 'Wybierz klienta…' },
    ...(clients.data ?? []),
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
