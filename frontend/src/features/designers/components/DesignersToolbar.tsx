import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { countFilters, FILTER_LIMITS } from '../designerFilters';
import type { DesignerFieldFilters } from '../types';
import { DesignerFiltersPanel } from './DesignerFiltersPanel';
import styles from './DesignersToolbar.module.scss';

interface DesignersToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  fieldFilters: DesignerFieldFilters;
  onApplyFilters: (filters: DesignerFieldFilters) => void;
  onClearFilters: () => void;
}

export function DesignersToolbar({
  searchText,
  onSearchChange,
  fieldFilters,
  onApplyFilters,
  onClearFilters,
}: DesignersToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilters = countFilters(fieldFilters);
  const filterLabel = activeFilters > 0 ? `Filtry (aktywne: ${activeFilters})` : 'Filtry';

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj projektanta"
        placeholder="Szukaj projektanta..."
        maxLength={FILTER_LIMITS.q}
        value={searchText}
        onChange={onSearchChange}
      />

      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy projektantów"
        renderTrigger={(triggerProps) => (
          <IconButton label={filterLabel} active={activeFilters > 0} {...triggerProps}>
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <DesignerFiltersPanel
          value={fieldFilters}
          onApply={(filters) => {
            onApplyFilters(filters);
            setFiltersOpen(false);
          }}
          onClear={() => {
            onClearFilters();
            setFiltersOpen(false);
          }}
        />
      </Popover>
    </div>
  );
}
