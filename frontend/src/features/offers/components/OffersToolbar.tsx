import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { countFilters, SEARCH_MAX_LENGTH, type PanelFilters } from '../offerFilters';
import { OfferFiltersPanel } from './OfferFiltersPanel';
import styles from './OffersToolbar.module.scss';

interface OffersToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  panelFilters: PanelFilters;
  onApplyFilters: (filters: PanelFilters) => void;
}

export function OffersToolbar({
  searchText,
  onSearchChange,
  panelFilters,
  onApplyFilters,
}: OffersToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = countFilters(panelFilters);

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj oferty"
        placeholder="Szukaj oferty..."
        maxLength={SEARCH_MAX_LENGTH}
        value={searchText}
        onChange={onSearchChange}
      />
      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy ofert"
        renderTrigger={(triggerProps) => (
          <IconButton
            label={activeFilters > 0 ? `Filtry (aktywne: ${activeFilters})` : 'Filtry'}
            active={activeFilters > 0}
            {...triggerProps}
          >
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <OfferFiltersPanel
          value={panelFilters}
          onApply={(filters) => {
            onApplyFilters(filters);
            setFiltersOpen(false);
          }}
        />
      </Popover>
    </div>
  );
}
