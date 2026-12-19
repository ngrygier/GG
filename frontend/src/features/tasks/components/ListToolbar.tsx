import { useState, type ReactNode } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { SEARCH_MAX_LENGTH } from '../filters';
import styles from './ListToolbar.module.scss';

interface ListToolbarProps {
  searchLabel: string;
  searchText: string;
  onSearchChange: (value: string) => void;
  filtersLabel: string;
  activeFilters: number;
  /** Panel filtrów; `close` zamyka go po zastosowaniu lub wyczyszczeniu. */
  renderFilters: (close: () => void) => ReactNode;
}

/** Wyszukiwarka i przycisk filtrów nad listą zadań lub ogłoszeń. */
export function ListToolbar({
  searchLabel,
  searchText,
  onSearchChange,
  filtersLabel,
  activeFilters,
  renderFilters,
}: ListToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label={searchLabel}
        placeholder={`${searchLabel}...`}
        maxLength={SEARCH_MAX_LENGTH}
        value={searchText}
        onChange={onSearchChange}
      />
      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label={filtersLabel}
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
        {renderFilters(() => setFiltersOpen(false))}
      </Popover>
    </div>
  );
}
