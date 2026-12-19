import type { MouseEvent, ReactNode } from 'react';
import { cx } from '@/utils/cx';
import styles from './DataTable.module.scss';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  /** Opis tabeli dla czytników ekranu. */
  caption: string;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string | number;
  /**
   * Kliknięcie w dowolnym miejscu wiersza. Dostęp z klawiatury zapewnia link w jednej z komórek
   * (np. nazwa klienta) - kliknięcia w linki i przyciski nie są tu obsługiwane drugi raz.
   */
  onRowActivate?: (row: T) => void;
  /** Zamiast wierszy, np. stan ładowania, błędu lub pustej listy. */
  placeholder?: ReactNode;
  /** Wyszarzenie podczas odświeżania danych (poprzednie wyniki zostają widoczne). */
  isStale?: boolean;
  /** Dla tabel z 2-3 krótkimi kolumnami: mieści się na telefonie bez przewijania w poziomie. */
  compact?: boolean;
}

function isFromInteractiveElement(event: MouseEvent): boolean {
  return event.target instanceof Element && event.target.closest('a, button, input') !== null;
}

/** Generyczna tabela danych - kolumny jako konfiguracja, wspólny wygląd dla wszystkich modułów. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowKey,
  onRowActivate,
  placeholder,
  isStale = false,
  compact = false,
}: DataTableProps<T>) {
  const handleClick = (event: MouseEvent, row: T) => {
    if (onRowActivate && !isFromInteractiveElement(event)) {
      onRowActivate(row);
    }
  };

  return (
    <div className={styles.scroll}>
      <table
        className={cx(styles.table, compact && styles.compact, isStale && styles.stale)}
        aria-busy={isStale}
      >
        <caption className={styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={styles.headerCell}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {placeholder ? (
            <tr>
              <td colSpan={columns.length}>{placeholder}</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className={cx(styles.row, onRowActivate && styles.clickable)}
                onClick={(event) => handleClick(event, row)}
              >
                {columns.map((column) => (
                  <td key={column.key} className={styles.cell}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
