import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { getStatusLabel } from '../format';
import type { OfferStatus } from '../types';

const TONES: Readonly<Record<OfferStatus, StatusTone>> = {
  NEW: 'neutral',
  SENT: 'warning',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  return <StatusBadge tone={TONES[status] ?? 'neutral'} label={getStatusLabel(status)} />;
}
