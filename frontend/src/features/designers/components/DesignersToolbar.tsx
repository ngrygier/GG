import { useState } from 'react';
import { Funnel } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { InlineSelect } from '@/components/ui/InlineSelect';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { DEFAULT_SORT, isDesignerSort, SEARCH_MAX_LENGTH } from '../designerFilters';
import type { DesignerKind, DesignerSort } from '../types';
import { DesignerFiltersPanel } from './DesignerFiltersPanel';
import styles from './DesignersToolbar.module.scss';

/** Wszystkie kolejności obsługiwane przez backend (`DesignerService.SORTABLE_FIELDS` x `asc|desc`). */
const SORT_OPTIONS: readonly { value: DesignerSort; label: string }[] = [
  { value: 'lastName,asc', label: 'Alfabetycznie A–Z' },
  { value: 'lastName,desc', label: 'Alfabetycznie Z–A' },
  { value: 'id,desc', label: 'Od najnowszych' },
  { value: 'id,asc', label: 'Od najstarszych' },
];

interface DesignersToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  /** Wartość parametru `sort`; brak = domyślna kolejność backendu. */
  sort: DesignerSort | undefined;
  onSortChange: (sort: DesignerSort) => void;
  /** Wybrany rodzaj projektanta; brak = wszyscy. */
  kind: DesignerKind | undefined;
  onKindChange: (kind: DesignerKind | undefined) => void;
}

export function DesignersToolbar({
  searchText,
  onSearchChange,
  sort,
  onSortChange,
  kind,
  onKindChange,
}: DesignersToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const applyKind = (next: DesignerKind | undefined) => {
    onKindChange(next);
    setFiltersOpen(false);
  };

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj projektanta"
        placeholder="Szukaj projektanta..."
        maxLength={SEARCH_MAX_LENGTH}
        value={searchText}
        onChange={onSearchChange}
      />

      <InlineSelect
        className={styles.sort}
        label="Sortuj"
        options={SORT_OPTIONS}
        value={sort ?? DEFAULT_SORT}
        onChange={(value) => {
          if (isDesignerSort(value)) {
            onSortChange(value);
          }
        }}
      />

      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy projektantów"
        renderTrigger={(triggerProps) => (
          <IconButton
            label={kind ? 'Filtry (aktywne: 1)' : 'Filtry'}
            active={kind !== undefined}
            {...triggerProps}
          >
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <DesignerFiltersPanel
          kind={kind}
          onApply={applyKind}
          onClear={() => applyKind(undefined)}
        />
      </Popover>
    </div>
  );
}
