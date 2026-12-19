import { useId } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  addressErrorKey,
  type AddressFieldName,
  type AddressFormValues,
  type ClientFormErrors,
} from '../clientForm';
import styles from './AddressFields.module.scss';
import { AddressInputs } from './AddressInputs';

interface AddressFieldsProps {
  index: number;
  address: AddressFormValues;
  errors: ClientFormErrors;
  disabled: boolean;
  onChange: (field: AddressFieldName, value: string) => void;
  onRemove: () => void;
}

/** Jeden z adresów w formularzu nowego klienta (zapisywany razem z klientem). */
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

      <AddressInputs
        address={address}
        errors={errors}
        getFieldKey={(field) => addressErrorKey(index, field)}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}
