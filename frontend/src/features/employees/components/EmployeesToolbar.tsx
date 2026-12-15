import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { SEARCH_MAX_LENGTH } from '../employeeFilters';
import type { EmployeePosition } from '../types';
import { EmployeeFiltersPanel } from './EmployeeFiltersPanel';
import styles from './EmployeesToolbar.module.scss';

interface EmployeesToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  position: EmployeePosition | undefined;
  onPositionChange: (position: EmployeePosition | undefined) => void;
}

export function EmployeesToolbar({
  searchText,
  onSearchChange,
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
