import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';

export interface DeleteClientErrorInfo {
  message: string;
  /** Usunięcia nie da się wykonać (409) - ponowienie nic nie da, przycisk potwierdzenia jest ukrywany. */
  blocked: boolean;
  /** Klient już nie istnieje (404) - po zamknięciu okna wracamy do listy. */
  gone: boolean;
}

/**
 * Nazwy powiązań z komunikatu `ClientService.delete` ("... cannot be deleted because it has related offers,
 * projects, designer commissions") -> polskie nazwy.
 */
const RELATION_LABELS: Readonly<Record<string, string>> = {
  offers: 'oferty',
  projects: 'projekty',
  'designer commissions': 'prowizje projektantów',
};

const RELATED_MARKER = 'has related ';

function describeRelations(detail: string | undefined): string | null {
  const start = detail?.indexOf(RELATED_MARKER) ?? -1;
  if (!detail || start < 0) {
    return null;
  }
  const relations = detail
    .slice(start + RELATED_MARKER.length)
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const labels = relations.map((name) => RELATION_LABELS[name]);
  // Nieznany format - lepiej pokazać ogólny komunikat niż zgadywać.
  return labels.every(Boolean) && labels.length > 0 ? labels.join(', ') : null;
}

/** Komunikat dla nieudanego `DELETE /api/clients/{id}`. */
export function describeDeleteClientError(error: unknown): DeleteClientErrorInfo {
  if (isApiError(error) && error.isConflict) {
    const relations = describeRelations(error.problem.detail);
    return {
      message: relations
        ? `Nie można usunąć klienta, ponieważ ma powiązane dane: ${relations}.`
        : 'Nie można usunąć klienta, ponieważ ma powiązane dane w systemie.',
      blocked: true,
      gone: false,
    };
  }
  if (isApiError(error) && error.isNotFound) {
    return { message: 'Ten klient został już usunięty.', blocked: true, gone: true };
  }
  return { message: getErrorMessage(error), blocked: false, gone: false };
}
