import {
  CalendarDays,
  ClipboardList,
  FilePen,
  FileText,
  FolderOpen,
  IdCard,
  LayoutGrid,
  ListTodo,
  PencilRuler,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { paths } from '@/app/paths';
import { hasPermission, Permissions, type PermissionName } from '@/auth/permissions';
import type { AuthSession } from '@/auth/types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /**
   * Uprawnienie z tokenu wymagane do modułu - to samo, którego backend wymaga do odczytu jego danych
   * (`@PreAuthorize`). Brak = moduł dostępny dla każdego zalogowanego użytkownika.
   */
  permission?: PermissionName;
}

/**
 * Menu główne w kolejności z projektu Figmy. Nowy moduł = nowy wpis tutaj + trasa w app/router.tsx.
 * Ikony dobrane do projektu z zestawu lucide-react - do podmiany na ikony z Figmy, jeśli będą dostępne.
 */
export const MAIN_NAV: readonly NavItem[] = [
  { to: paths.home, label: 'Strona główna', icon: LayoutGrid },
  { to: paths.clients, label: 'Klienci', icon: Users, permission: Permissions.CLIENT_READ },
  {
    to: paths.designers,
    label: 'Projektanci',
    icon: PencilRuler,
    permission: Permissions.DESIGNER_READ,
  },
  { to: paths.offers, label: 'Oferty', icon: FileText, permission: Permissions.OFFER_READ },
  { to: paths.projects, label: 'Projekty', icon: FolderOpen, permission: Permissions.PROJECT_READ },
  { to: paths.contracts, label: 'Umowy', icon: FilePen, permission: Permissions.CONTRACT_READ },
  // Wspólny moduł terminów z różnych części CRM - dostępny dla każdego zalogowanego. Dane źródłowe
  // (oferty, projekty, umowy) będą filtrowane według uprawnień do tych modułów.
  { to: paths.calendar, label: 'Kalendarz', icon: CalendarDays },
  { to: paths.employees, label: 'Pracownicy', icon: IdCard, permission: Permissions.EMPLOYEE_READ },
  {
    to: paths.tasks,
    label: 'Zadania i ogłoszenia',
    icon: ClipboardList,
    permission: Permissions.TASK_READ,
  },
  // Zadania zalogowanego pracownika z możliwością dodania własnego - OWNER i OFFICE_WORKER.
  {
    to: paths.myTasks,
    label: 'Moje zadania',
    icon: ListTodo,
    permission: Permissions.TASK_CREATE_OWN,
  },
];

/** Pozycje w stopce sidebara. */
export const FOOTER_NAV: readonly NavItem[] = [
  { to: paths.settings, label: 'Ustawienia', icon: Settings },
];

const IMPLEMENTED_PATHS: readonly string[] = [
  paths.home,
  paths.clients,
  paths.designers,
  paths.offers,
  paths.projects,
  paths.contracts,
  paths.employees,
  paths.tasks,
  paths.myTasks,
  paths.settings,
];

/** Moduły jeszcze niezaimplementowane - prowadzą do strony "Moduł w przygotowaniu". */
export const PLACEHOLDER_NAV: readonly NavItem[] = [...MAIN_NAV, ...FOOTER_NAV].filter(
  (item) => !IMPLEMENTED_PATHS.includes(item.to),
);

/** Czy moduł z menu jest dostępny dla sesji - wspólne dla sidebara i tras modułów w przygotowaniu. */
export function canAccessNavItem(session: AuthSession | null, item: NavItem): boolean {
  return item.permission === undefined || hasPermission(session, item.permission);
}
