import { StatusBadge } from '@/components/ui/StatusBadge';
import { getStatusLabel, getStatusTone } from '../format';
import type { ProjectStatus } from '../types';

export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  return (
    <StatusBadge
      tone={getStatusTone(status)}
      label={getStatusLabel(status)}
      className={className}
    />
  );
}
