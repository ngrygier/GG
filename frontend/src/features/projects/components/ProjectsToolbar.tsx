import { useState } from 'react';
import { Funnel } from 'lucide-react';
import type { SelectOption } from '@/components/ui/FormField';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { SearchInput } from '@/components/ui/SearchInput';
import { countFilters, SEARCH_MAX_LENGTH, type PanelFilters } from '../projectFilters';
import { ProjectFiltersPanel } from './ProjectFiltersPanel';
import styles from './ProjectsToolbar.module.scss';

interface ProjectsToolbarProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  panelFilters: PanelFilters;
  clientOptions: readonly SelectOption[] | null;
  onApplyFilters: (filters: PanelFilters) => void;
}

/**
 * Pasek nad tabelą jak w projekcie graficznym: szeroka wyszukiwarka i przycisk filtrów. Sortowanie jest
 * w panelu filtrów, żeby pasek wyglądał jak w projekcie.
 */
export function ProjectsToolbar({
  searchText,
  onSearchChange,
  panelFilters,
  clientOptions,
  onApplyFilters,
}: ProjectsToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = countFilters(panelFilters);
  const isSorted = panelFilters.sort !== undefined;

  let filtersLabel = 'Filtry i sortowanie';
  if (activeFilters > 0) {
    filtersLabel = `Filtry (aktywne: ${activeFilters})`;
  } else if (isSorted) {
    filtersLabel = 'Filtry (zmieniona kolejność)';
  }

  return (
    <div className={styles.toolbar}>
      <SearchInput
        className={styles.search}
        label="Szukaj projektu"
        placeholder="Szukaj projektu..."
        maxLength={SEARCH_MAX_LENGTH}
        value={searchText}
        onChange={onSearchChange}
        title="Nazwa lub opis projektu, adres montażu albo klient"
      />

      <Popover
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        label="Filtry listy projektów"
        renderTrigger={(triggerProps) => (
          <IconButton label={filtersLabel} active={activeFilters > 0 || isSorted} {...triggerProps}>
            <Funnel size={18} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        )}
      >
        <ProjectFiltersPanel
          value={panelFilters}
          clientOptions={clientOptions}
          onApply={(filters) => {
            onApplyFilters(filters);
            setFiltersOpen(false);
          }}
        />
      </Popover>
    </div>
  );
}
