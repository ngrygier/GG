import { paths } from '@/app/paths';

/** Stan nawigacji między widokami projektów - adres listy (z filtrami i stroną), do której wracamy. */
export interface ProjectsNavigationState {
  from: string;
  /** Edycję otwarto ze szczegółów - powrót to krok wstecz w historii. */
  fromDetails?: boolean;
}

export function isFromDetails(state: unknown): boolean {
  return (state as { fromDetails?: unknown } | null)?.fromDetails === true;
}

/** Adres powrotu do listy z zachowanymi filtrami; przyjmuje tylko adresy listy projektów. */
export function getListBackTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' &&
    (from === paths.projects || from.startsWith(`${paths.projects}?`))
    ? from
    : paths.projects;
}

/** Zakładki szczegółów projektu - zapisywane w adresie (`?tab=`), żeby link prowadził do tej samej zakładki. */
export const PROJECT_TABS = ['summary', 'tasks', 'chat'] as const;

export type ProjectTab = (typeof PROJECT_TABS)[number];

export function parseProjectTab(params: URLSearchParams): ProjectTab {
  return PROJECT_TABS.find((tab) => tab === params.get('tab')) ?? 'summary';
}

/** Identyfikatory elementów zakładki i jej panelu (powiązanie ARIA `aria-controls` / `aria-labelledby`). */
export function tabId(tab: ProjectTab): string {
  return `project-tab-${tab}`;
}

export function panelId(tab: ProjectTab): string {
  return `project-panel-${tab}`;
}
