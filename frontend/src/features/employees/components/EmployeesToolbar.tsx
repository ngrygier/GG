import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { InlineSelect } from '@/components/ui/InlineSelect';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { DEFAULT_SORT, isEmployeeSort, SEARCH_MAX_LENGTH } from '../employeeFilters';
import type { EmployeePosition, EmployeeSort } from '../types';
import { EmployeeFiltersPanel } from './EmployeeFiltersPanel';
import styles from './EmployeesToolbar.module.scss';

/** Sortuje backend - po nazwisku, a przy takim samym nazwisku po imieniu. */
const SORT_OPTIONS: readonly { value: EmployeeSort; label: string }[] = [
  { value: 'lastName,asc', label: 'Alfabetycznie A–Z' },
  { value: 'lastName,desc', label: 'Alfabetycznie Z–A' },
];

interface EmployeesToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  sort: EmployeeSort | undefined;
  onSortChange: (sort: EmployeeSort) => void;
  position: EmployeePosition | undefined;
  onPositionChange: (position: EmployeePosition | undefined) => void;
}

export function EmployeesToolbar({
  searchText,
  onSearchChange,
  sort,
  onSortChange,
  position,
  onPositionChange,
}: EmployeesToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasFilter = position !== undefined;

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj pracownika"
        placeholder="Szukaj pracownika..."
        maxLength={SEARCH_MAX_LENGTH}
        value={searchText}
        onChange={onSearchChange}
      />

      <InlineSelect
        className={styles.sort}
        label="Sortuj"
        options={SORT_OPTIONS}
        value={sort ?? DEFAULT_SORT}
        onChange={(next) => {
          if (isEmployeeSort(next)) {
            onSortChange(next);
          }
        }}
      />

      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy pracowników"
        renderTrigger={(triggerProps) => (
          <IconButton
            label={hasFilter ? 'Filtry (aktywne: 1)' : 'Filtry'}
            active={hasFilter}
            {...triggerProps}
          >
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <EmployeeFiltersPanel
          value={position}
          onApply={(next) => {
            onPositionChange(next);
            setFiltersOpen(false);
          }}
        />
      </Popover>
    </div>
  );
}
