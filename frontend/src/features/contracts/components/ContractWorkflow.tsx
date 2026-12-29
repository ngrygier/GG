import { FilePen, FileText, FolderOpen, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/cx';
import { getStatusLabel } from '../format';
import type { Contract } from '../types';
import styles from './ContractWorkflow.module.scss';

type StepState = 'done' | 'current' | 'waiting' | 'unavailable';

interface Step {
  key: string;
  label: string;
  icon: LucideIcon;
  state: StepState;
  caption: string;
}

const STATE_LABELS: Readonly<Record<StepState, string>> = {
  done: 'etap zakończony',
  current: 'bieżący etap',
  waiting: 'etap oczekujący',
  unavailable: 'etap niedostępny',
};

interface ContractWorkflowProps {
  contract: Contract;
  /** Numer oferty źródłowej; `undefined` - nieznany (ładowanie lub brak `OFFER_READ`). */
  offerNumber?: string;
}

/** Etapy procesu Oferta -> Umowa -> Projekt z zaznaczonym miejscem, w którym jest umowa. */
export function ContractWorkflow({ contract, offerNumber }: ContractWorkflowProps) {
  const isSigned = contract.status === 'SIGNED';
  const hasProject = contract.projectId !== null;

  let projectStep: Pick<Step, 'state' | 'caption'>;
  if (hasProject) {
    projectStep = { state: 'done', caption: 'Projekt powiązany' };
  } else if (isSigned) {
    projectStep = { state: 'unavailable', caption: 'Tworzenie projektu niedostępne' };
  } else {
    projectStep = { state: 'waiting', caption: 'Po podpisaniu umowy' };
  }

  const steps: Step[] = [
    {
      key: 'offer',
      label: 'Oferta',
      icon: FileText,
      ...(contract.offerId === null
        ? { state: 'unavailable', caption: 'Umowa bez oferty' }
        : { state: 'done', caption: offerNumber ?? `Oferta #${contract.offerId}` }),
    },
    {
      key: 'contract',
      label: 'Umowa',
      icon: FilePen,
      state: isSigned ? 'done' : 'current',
      caption: getStatusLabel(contract.status),
    },
    { key: 'project', label: 'Projekt', icon: FolderOpen, ...projectStep },
  ];

  return (
    <ol className={styles.workflow} aria-label="Etapy procesu">
      {steps.map(({ key, label, icon: Icon, state, caption }) => (
        <li
          key={key}
          className={cx(styles.step, styles[state])}
          aria-current={state === 'current' ? 'step' : undefined}
        >
          <span className={styles.marker} aria-hidden="true">
            <Icon size={16} strokeWidth={1.75} />
          </span>
          <span className={styles.text}>
            <span className={styles.label}>
              {label}
              <span className={styles.srOnly}> - {STATE_LABELS[state]}</span>
            </span>
            <span className={styles.caption}>{caption}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
