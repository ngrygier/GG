import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { InlineSelect } from '@/components/ui/InlineSelect';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { DEFAULT_SORT, FILTER_LIMITS, type PanelFilters } from '../clientFilters';
import { ClientFiltersPanel } from './ClientFiltersPanel';
import styles from './ClientsToolbar.module.scss';

/** Wartości `sort` z `ClientService.SORTABLE_FIELDS`; sortuje backend (`sortName` - firmy i osoby razem). */
const SORT_OPTIONS = [
  { value: 'sortName,asc', label: 'Alfabetycznie A–Z' },
  { value: 'createdAt,desc', label: 'Od najnowszych' },
  { value: 'createdAt,asc', label: 'Od najstarszych' },
] as const;

interface ClientsToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  /** Wartość parametru `sort`; brak = domyślna kolejność backendu. */
  sort: string | undefined;
  onSortChange: (sort: string) => void;
  panelFilters: PanelFilters;
  activePanelFilters: number;
  onApplyFilters: (filters: PanelFilters) => void;
  onClearFilters: () => void;
}

export function ClientsToolbar({
  searchText,
  onSearchChange,
  sort,
  onSortChange,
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

      <InlineSelect
        className={styles.sort}
        label="Sortuj"
        options={SORT_OPTIONS}
        value={sort ?? DEFAULT_SORT}
        onChange={onSortChange}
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
