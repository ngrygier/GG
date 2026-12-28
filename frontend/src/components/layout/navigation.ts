import {
  CalendarDays,
  ClipboardList,
  FilePen,
  FileText,
  FolderOpen,
  IdCard,
  LayoutGrid,
  PencilRuler,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { paths } from '@/app/paths';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Menu główne w kolejności z projektu Figmy. Nowy moduł = nowy wpis tutaj + trasa w app/router.tsx.
 * Ikony dobrane do projektu z zestawu lucide-react - do podmiany na ikony z Figmy, jeśli będą dostępne.
 */
export const MAIN_NAV: readonly NavItem[] = [
  { to: paths.home, label: 'Strona główna', icon: LayoutGrid },
  { to: paths.clients, label: 'Klienci', icon: Users },
  { to: paths.designers, label: 'Projektanci', icon: PencilRuler },
  { to: paths.offers, label: 'Oferty', icon: FileText },
  { to: paths.projects, label: 'Projekty', icon: FolderOpen },
  { to: paths.contracts, label: 'Umowy', icon: FilePen },
  { to: paths.calendar, label: 'Kalendarz', icon: CalendarDays },
  { to: paths.employees, label: 'Pracownicy', icon: IdCard },
  { to: paths.tasks, label: 'Zadania i ogłoszenia', icon: ClipboardList },
];

/** Pozycje w stopce sidebara. */
export const FOOTER_NAV: readonly NavItem[] = [
  { to: paths.settings, label: 'Ustawienia', icon: Settings },
];

const IMPLEMENTED_PATHS: readonly string[] = [
  paths.home,
  paths.clients,
  paths.designers,
  paths.employees,
  paths.tasks,
  paths.settings,
];

/** Moduły jeszcze niezaimplementowane - prowadzą do strony "Moduł w przygotowaniu". */
export const PLACEHOLDER_NAV: readonly NavItem[] = [...MAIN_NAV, ...FOOTER_NAV].filter(
  (item) => !IMPLEMENTED_PATHS.includes(item.to),
);
