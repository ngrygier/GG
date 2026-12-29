import { StatusBadge } from '@/components/ui/StatusBadge';
import { getStatusLabel, STATUS_TONES } from '../format';
import type { OfferStatus } from '../types';

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  return <StatusBadge tone={STATUS_TONES[status] ?? 'neutral'} label={getStatusLabel(status)} />;
}
