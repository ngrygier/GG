import { useRef, type KeyboardEvent } from 'react';
import { ClipboardList, LayoutList, MessagesSquare, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/cx';
import { panelId, tabId, type ProjectTab } from '../navigation';
import styles from './ProjectDetailTabs.module.scss';

const TABS: readonly { value: ProjectTab; label: string; icon: LucideIcon }[] = [
  { value: 'summary', label: 'Podsumowanie', icon: LayoutList },
  { value: 'tasks', label: 'Zadania', icon: ClipboardList },
  { value: 'chat', label: 'Czat', icon: MessagesSquare },
];

interface ProjectDetailTabsProps {
  value: ProjectTab;
  onChange: (tab: ProjectTab) => void;
}

/** Zakładki szczegółów projektu (wzorzec ARIA tabs: strzałki przełączają zakładki). */
export function ProjectDetailTabs({ value, onChange }: ProjectDetailTabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((tab) => tab.value === value);
    let next: number;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = TABS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const tab = TABS[next];
    if (tab) {
      onChange(tab.value);
      refs.current[next]?.focus();
    }
  };

  return (
    <div
      className={styles.tabs}
      role="tablist"
      aria-label="Sekcje projektu"
      onKeyDown={handleKeyDown}
    >
      {TABS.map(({ value: tab, label, icon: Icon }, index) => {
        const selected = tab === value;
        return (
          <button
            key={tab}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={tabId(tab)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(tab)}
            tabIndex={selected ? 0 : -1}
            className={cx(styles.tab, selected && styles.active)}
            onClick={() => onChange(tab)}
          >
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
