import { InlineSelect } from '@/components/ui/InlineSelect';
import { DEFAULT_SORT, isContractSort } from '../contractFilters';
import type { ContractSort } from '../types';
import styles from './ContractsToolbar.module.scss';

/**
 * Kolejność wykonuje backend (`sort`). Bez sortowania malejąco po dacie podpisania - niepodpisane umowy
 * (bez daty) trafiłyby wtedy na początek listy.
 */
const SORT_OPTIONS: readonly { value: ContractSort; label: string }[] = [
  { value: 'id,desc', label: 'Najnowsze' },
  { value: 'id,asc', label: 'Najstarsze' },
  { value: 'contractNumber,asc', label: 'Numer umowy – rosnąco' },
  { value: 'contractNumber,desc', label: 'Numer umowy – malejąco' },
  { value: 'contractValue,desc', label: 'Wartość – najwyższa' },
  { value: 'contractValue,asc', label: 'Wartość – najniższa' },
  { value: 'signedDate,asc', label: 'Data podpisania – najstarsze' },
];

interface ContractsToolbarProps {
  /** `undefined` - domyślna kolejność ({@link DEFAULT_SORT}). */
  sort: ContractSort | undefined;
  onSortChange: (sort: ContractSort | undefined) => void;
}

/**
 * Pasek nad tabelą. `GET /api/contracts` nie obsługuje wyszukiwania ani filtrów, a filtrowanie samej bieżącej
 * strony dawałoby niepełne wyniki - dlatego jest tu tylko sortowanie.
 */
export function ContractsToolbar({ sort, onSortChange }: ContractsToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <InlineSelect
        className={styles.sort}
        label="Sortuj"
        options={SORT_OPTIONS}
        value={sort ?? DEFAULT_SORT}
        onChange={(next) => {
          if (isContractSort(next)) {
            onSortChange(next === DEFAULT_SORT ? undefined : next);
          }
        }}
      />
    </div>
  );
}
