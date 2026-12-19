import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import styles from './Pagination.module.scss';

interface PaginationProps {
  /** Bieżąca strona, liczona od 0 (jak w `PageResponse`). Użytkownik widzi numerację od 1. */
  page: number;
  /** Liczba elementów na stronie - do wyliczenia zakresu. */
  size: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  /** Nazwa elementów przed zakresem, np. "Klienci" -> "Klienci 21–40 z 57". */
  itemsLabel?: string;
}

/** Nawigacja po stronach listy z backendu (`PageResponse`). Niezależna od modułu, stan trzyma rodzic. */
export function Pagination({
  page,
  size,
  totalPages,
  totalElements,
  onPageChange,
  itemsLabel = 'Wyniki',
}: PaginationProps) {
  const from = Math.min(page * size + 1, totalElements);
  const to = Math.min((page + 1) * size, totalElements);

  return (
    <nav className={styles.pagination} aria-label="Strony listy">
      <span className={styles.range}>
        {itemsLabel} {from}–{to} z {totalElements}
      </span>

      <div className={styles.controls}>
        <Button
          variant="ghost"
          icon={<ChevronLeft size={14} />}
          aria-label="Poprzednia strona"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          <span className={styles.buttonLabel}>Poprzednia</span>
        </Button>
        <span className={styles.status} role="status">
          Strona {page + 1} z {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="ghost"
          aria-label="Następna strona"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          <span className={styles.buttonLabel}>Następna</span>
          <ChevronRight size={14} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
