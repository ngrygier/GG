import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, type SelectOption } from '@/components/ui/FormField';
import { isDesignerKind } from '../designerFilters';
import type { DesignerKind } from '../types';
import styles from './DesignerFiltersPanel.module.scss';

const KIND_OPTIONS: readonly SelectOption[] = [
  { value: '', label: 'Wszyscy' },
  { value: 'INDIVIDUAL', label: 'Osoba prywatna' },
  { value: 'COMPANY', label: 'Studio projektowe' },
];

interface DesignerFiltersPanelProps {
  kind: DesignerKind | undefined;
  onApply: (kind: DesignerKind | undefined) => void;
  onClear: () => void;
}

/** Panel filtrów - tylko rodzaj projektanta. Dane tekstowe (nazwa, telefon, e-mail) obejmuje wyszukiwarka (`q`). */
export function DesignerFiltersPanel({ kind, onApply, onClear }: DesignerFiltersPanelProps) {
  const [draft, setDraft] = useState(kind);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(draft);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.heading}>Filtry</p>

      <SelectField
        label="Rodzaj projektanta"
        options={KIND_OPTIONS}
        value={draft ?? ''}
        onChange={({ target }) => setDraft(isDesignerKind(target.value) ? target.value : undefined)}
      />

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClear}>
          Wyczyść
        </Button>
        <Button type="submit">Zastosuj</Button>
      </div>
    </form>
  );
}
