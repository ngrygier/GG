import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { TASK_STATUS_LABELS } from '../format';
import type { TaskStatus } from '../types';

const TONES: Readonly<Record<TaskStatus, StatusTone>> = {
  TO_DO: 'success',
  IN_PROGRESS: 'warning',
  DONE: 'neutral',
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <StatusBadge tone={TONES[status]} label={TASK_STATUS_LABELS[status]} />;
}
