import { useState } from 'react';
import { TextField } from '@/components/ui/FormField';
import { compact, validateTaskFilters } from '../filters';
import { useEmployeeOptions, useProjectOptions } from '../hooks/useSelectOptions';
import type { TaskPanelFilters } from '../types';
import { DateRange, FiltersPanel } from './FiltersPanel';
import { OptionsSelect } from './OptionsSelect';

interface TaskFiltersPanelProps {
  value: TaskPanelFilters;
  /** Filtr pracownika istnieje tylko w widoku wszystkich zadań. */
  withEmployee: boolean;
  onApply: (filters: TaskPanelFilters) => void;
}

type DateKey = 'deadlineFrom' | 'deadlineTo' | 'createdFrom' | 'createdTo';

/** Filtry obsługiwane przez `GET /api/tasks`. Status wybiera się kafelkami nad tabelą. */
export function TaskFiltersPanel({ value, withEmployee, onApply }: TaskFiltersPanelProps) {
  const [draft, setDraft] = useState(value);
  const employees = useEmployeeOptions(withEmployee);
  const projects = useProjectOptions();
  const errors = validateTaskFilters(draft);

  const setId = (key: 'employeeId' | 'projectId') => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [key]: Number(event.target.value) || undefined }));

  const dateField = (key: DateKey, label: string) => (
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
      {withEmployee && (
        <OptionsSelect
          label="Pracownik"
          emptyLabel="Wszyscy"
          query={employees}
          value={String(draft.employeeId ?? '')}
          onChange={setId('employeeId')}
        />
      )}
      <OptionsSelect
        label="Projekt"
        emptyLabel="Wszystkie"
        query={projects}
        value={String(draft.projectId ?? '')}
        onChange={setId('projectId')}
      />
      <DateRange>
        {dateField('deadlineFrom', 'Termin od')}
        {dateField('deadlineTo', 'Termin do')}
      </DateRange>
      <DateRange>
        {dateField('createdFrom', 'Utworzone od')}
        {dateField('createdTo', 'Utworzone do')}
      </DateRange>
    </FiltersPanel>
  );
}
