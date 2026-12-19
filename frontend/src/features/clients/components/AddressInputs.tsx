import { useId, type ChangeEvent } from 'react';
import { TextField } from '@/components/ui/FormField';
import {
  CLIENT_LIMITS,
  type AddressFieldName,
  type AddressFormValues,
  type ClientFormErrors,
} from '../clientForm';
import styles from './AddressInputs.module.scss';

/** Podpowiedzi nazwy adresu - można wpisać dowolną inną. */
const LABEL_SUGGESTIONS = ['Siedziba główna', 'Biuro', 'Adres inwestycji', 'Magazyn'] as const;

interface AddressInputsProps {
  address: AddressFormValues;
  errors: ClientFormErrors;
  /** Nazwa pola i zarazem klucz jego błędu, np. `street` albo `addresses[0].street`. */
  getFieldKey: (field: AddressFieldName) => string;
  disabled: boolean;
  onChange: (field: AddressFieldName, value: string) => void;
}

/**
 * Pola adresu (`ClientAddressRequestDTO`) - wspólne dla nowego klienta i adresów istniejącego klienta.
 * Kod pocztowy bez wymuszonego formatu - jak w backendzie.
 */
export function AddressInputs({
  address,
  errors,
  getFieldKey,
  disabled,
  onChange,
}: AddressInputsProps) {
  const suggestionsId = useId();

  const field = (name: AddressFieldName) => ({
    name: getFieldKey(name),
    value: address[name],
    error: errors[getFieldKey(name)],
    disabled,
    onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(name, event.target.value),
  });

  return (
    <>
      <div className={styles.grid}>
        <TextField
          label="Nazwa adresu"
          placeholder="np. Siedziba główna"
          maxLength={CLIENT_LIMITS.addressLabel}
          list={suggestionsId}
          {...field('label')}
        />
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
      <datalist id={suggestionsId}>
        {LABEL_SUGGESTIONS.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>
    </>
  );
}
