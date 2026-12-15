import { useId, type ChangeEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/FormField';
import {
  addressErrorKey,
  CLIENT_LIMITS,
  type AddressFieldName,
  type AddressFormValues,
  type ClientFormErrors,
} from '../clientForm';
import styles from './AddressFields.module.scss';

interface AddressFieldsProps {
  index: number;
  address: AddressFormValues;
  errors: ClientFormErrors;
  disabled: boolean;
  onChange: (field: AddressFieldName, value: string) => void;
  onRemove: () => void;
}

/** Pola jednego adresu (`ClientAddressRequestDTO`). Kod pocztowy bez wymuszonego formatu - jak w backendzie. */
export function AddressFields({
  index,
  address,
  errors,
  disabled,
  onChange,
  onRemove,
}: AddressFieldsProps) {
  const titleId = useId();
  const title = `Adres ${index + 1}`;

  const field = (name: AddressFieldName) => ({
    name: addressErrorKey(index, name),
    value: address[name],
    error: errors[addressErrorKey(index, name)],
    disabled,
    onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(name, event.target.value),
  });

  return (
    <div role="group" aria-labelledby={titleId} className={styles.address}>
      <div className={styles.header}>
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        <Button
          variant="ghost"
          icon={<Trash2 size={14} />}
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Usuń adres ${index + 1}`}
        >
          Usuń
        </Button>
      </div>

      <div className={styles.grid}>
        <TextField
          label="Ulica"
          required
          maxLength={CLIENT_LIMITS.street}
          autoComplete="address-line1"
          {...field('street')}
        />
        <TextField
          label="Nr budynku"
          required
          maxLength={CLIENT_LIMITS.buildingNumber}
          {...field('buildingNumber')}
        />
        <TextField
          label="Nr lokalu"
          maxLength={CLIENT_LIMITS.apartmentNumber}
          {...field('apartmentNumber')}
        />
        <TextField
          label="Kod pocztowy"
          required
          placeholder="np. 31-147"
          maxLength={CLIENT_LIMITS.postalCode}
          autoComplete="postal-code"
          {...field('postalCode')}
        />
        <TextField
          label="Miejscowość"
          required
          maxLength={CLIENT_LIMITS.city}
          autoComplete="address-level2"
          {...field('city')}
        />
      </div>
    </div>
  );
}
