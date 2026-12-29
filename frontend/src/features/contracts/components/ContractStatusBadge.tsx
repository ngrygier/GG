import { StatusBadge } from '@/components/ui/StatusBadge';
import { getStatusLabel, STATUS_TONES } from '../format';
import type { ContractStatus } from '../types';

export function ContractStatusBadge({ status }: { status: ContractStatus }) {
  return <StatusBadge tone={STATUS_TONES[status] ?? 'neutral'} label={getStatusLabel(status)} />;
}
