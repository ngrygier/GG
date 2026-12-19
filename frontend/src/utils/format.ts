/** Zastępnik wartości, której nie da się wyświetlić. */
export const EMPTY_VALUE = '—';

/**
 * Telefon do wyświetlenia. Backend zapisuje numer znormalizowany (`+` i cyfry), np. `500123456`
 * -> `500 123 456`, `+48500123456` -> `+48 500 123 456`. Inne formaty zostają bez zmian.
 */
export function formatPhone(phone: string): string {
  const match = /^(\+48)?(\d{3})(\d{3})(\d{3})$/.exec(phone);
  if (!match) {
    return phone;
  }
  const [, prefix, part1, part2, part3] = match;
  return [prefix, part1, part2, part3].filter(Boolean).join(' ');
}

const DATE_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/Warsaw',
});

/**
 * Data w formacie `dd.MM.yyyy` (strefa Europe/Warsaw, jak filtry dat w backendzie).
 * Przyjmuje `Instant` (ISO-8601) oraz `LocalDate` (`yyyy-MM-dd`).
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? EMPTY_VALUE : DATE_FORMAT.format(date);
}
