import { useState } from 'react';
import { SelectField, TextField } from '@/components/ui/FormField';
import { compact, validateAnnouncementFilters } from '../filters';
import { useEmployeeOptions } from '../hooks/useSelectOptions';
import type { AnnouncementPanelFilters } from '../types';
import { DateRange, FiltersPanel } from './FiltersPanel';
import { OptionsSelect } from './OptionsSelect';

const EXPIRED_OPTIONS = [
  { value: '', label: 'Tylko aktualne' },
  { value: 'true', label: 'Aktualne i wygasłe' },
];

interface AnnouncementFiltersPanelProps {
  value: AnnouncementPanelFilters;
  /** Lista autorów pochodzi z `GET /api/employees` (`EMPLOYEE_READ`). */
  withAuthor: boolean;
  /** `includeExpired` wymaga `ANNOUNCEMENT_UPDATE`. */
  withExpired: boolean;
  onApply: (filters: AnnouncementPanelFilters) => void;
}

/** Filtry obsługiwane przez `GET /api/announcements`. */
export function AnnouncementFiltersPanel({
  value,
  withAuthor,
  withExpired,
  onApply,
}: AnnouncementFiltersPanelProps) {
  const [draft, setDraft] = useState(value);
  const authors = useEmployeeOptions(withAuthor);
  const errors = validateAnnouncementFilters(draft);

  const dateField = (key: 'publishedFrom' | 'publishedTo', label: string) => (
    <TextField
      label={label}
      type="date"
      value={draft[key] ?? ''}
      error={errors[key]}
      onChange={(event) =>
        setDraft((current) => ({ ...current, [key]: event.target.value || undefined }))
      }
    />
  );

  return (
    <FiltersPanel
      hasErrors={Object.keys(errors).length > 0}
      onApply={() => onApply(compact(draft))}
      onClear={() => onApply({})}
    >
      {withAuthor && (
        <OptionsSelect
          label="Autor"
          emptyLabel="Wszyscy"
          query={authors}
          value={String(draft.authorId ?? '')}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              authorId: Number(event.target.value) || undefined,
            }))
          }
        />
      )}
      <DateRange>
        {dateField('publishedFrom', 'Opublikowane od')}
        {dateField('publishedTo', 'Opublikowane do')}
      </DateRange>
      {withExpired && (
        <SelectField
          label="Ważność"
          options={EXPIRED_OPTIONS}
          value={draft.includeExpired ? 'true' : ''}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              includeExpired: event.target.value === 'true' || undefined,
            }))
          }
        />
      )}
    </FiltersPanel>
  );
}
