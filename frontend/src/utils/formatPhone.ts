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
