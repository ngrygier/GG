import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { InlineSelect } from '@/components/ui/InlineSelect';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  countFilters,
  DEFAULT_SORT,
  isOfferSort,
  SEARCH_MAX_LENGTH,
  type PanelFilters,
} from '../offerFilters';
import type { OfferSort } from '../types';
import { OfferFiltersPanel } from './OfferFiltersPanel';
import styles from './OffersToolbar.module.scss';

/** Kolejność wykonuje backend (`sort`); deadline można tylko sortować, nie filtrować. */
const SORT_OPTIONS: readonly { value: OfferSort; label: string }[] = [
  { value: 'offerDate,desc', label: 'Data złożenia – najnowsze' },
  { value: 'offerDate,asc', label: 'Data złożenia – najstarsze' },
  { value: 'validUntil,asc', label: 'Deadline – najbliższy' },
  { value: 'validUntil,desc', label: 'Deadline – najdalszy' },
];

interface OffersToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  /** `undefined` - domyślna kolejność ({@link DEFAULT_SORT}). */
  sort: OfferSort | undefined;
  onSortChange: (sort: OfferSort | undefined) => void;
  panelFilters: PanelFilters;
  onApplyFilters: (filters: PanelFilters) => void;
}

export function OffersToolbar({
  searchText,
  onSearchChange,
  sort,
  onSortChange,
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

      <InlineSelect
        className={styles.sort}
        label="Sortuj"
        options={SORT_OPTIONS}
        value={sort ?? DEFAULT_SORT}
        onChange={(next) => {
          if (isOfferSort(next)) {
            onSortChange(next === DEFAULT_SORT ? undefined : next);
          }
        }}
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
