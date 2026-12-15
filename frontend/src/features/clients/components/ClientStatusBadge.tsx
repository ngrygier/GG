import { StatusBadge } from '@/components/ui/StatusBadge';

/** Status klienta (`ClientResponseDTO.active`): czy firma realizuje obecnie dla niego zlecenie. */
export function ClientStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <StatusBadge tone="success" label="Aktywny" />
  ) : (
    <StatusBadge tone="neutral" label="Nieaktywny" />
  );
}
