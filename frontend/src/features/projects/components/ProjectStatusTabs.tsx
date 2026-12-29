import type { ReactNode } from 'react';
import { StatusTabs, type StatusTab } from '@/components/ui/StatusTabs';
import { getStatusLabel, STATUS_TONES } from '../format';
import { PROJECT_STATUSES, type ProjectStatus } from '../types';

interface ProjectStatusTabsProps {
  value: ProjectStatus | undefined;
  onChange: (status: ProjectStatus | undefined) => void;
  /** Główna akcja widoku po prawej stronie paska ("Utwórz"). */
  action?: ReactNode;
}

/** Kolejność, nazwy i kolory z projektu graficznego strony głównej modułu. */
const TABS: readonly StatusTab<ProjectStatus>[] = [
  { label: 'Wszystkie' },
  ...PROJECT_STATUSES.map((status) => ({
    value: status,
    label: getStatusLabel(status),
    tone: STATUS_TONES[status],
  })),
];

/** Pasek nad listą projektów: filtr statusu (`status` w `GET /api/projects`) i główna akcja po prawej. */
export function ProjectStatusTabs({ value, onChange, action }: ProjectStatusTabsProps) {
  return (
    <StatusTabs
      tabs={TABS}
      value={value}
      onChange={onChange}
      label="Filtr statusu projektów"
      action={action}
    />
  );
}
