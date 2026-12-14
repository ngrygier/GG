import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { FILTER_LIMITS, type PanelFilters } from '../clientFilters';
import { ClientFiltersPanel } from './ClientFiltersPanel';
import styles from './ClientsToolbar.module.scss';

interface ClientsToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  panelFilters: PanelFilters;
  activePanelFilters: number;
  onApplyFilters: (filters: PanelFilters) => void;
  onClearFilters: () => void;
}

export function ClientsToolbar({
  searchText,
  onSearchChange,
  panelFilters,
  activePanelFilters,
  onApplyFilters,
  onClearFilters,
}: ClientsToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filterLabel = activePanelFilters > 0 ? `Filtry (aktywne: ${activePanelFilters})` : 'Filtry';

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj klientów"
        placeholder="Szukaj klientów..."
        maxLength={FILTER_LIMITS.q}
        value={searchText}
        onChange={onSearchChange}
      />

      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy klientów"
        renderTrigger={(triggerProps) => (
          <IconButton label={filterLabel} active={activePanelFilters > 0} {...triggerProps}>
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <ClientFiltersPanel
          value={panelFilters}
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
