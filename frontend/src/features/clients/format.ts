import { EMPTY_VALUE } from '@/utils/format';
import type { Client, ClientAddress } from './types';

function hasText(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value.trim() !== '';
}

/**
 * Nazwa klienta: nazwa firmy, jeśli jest uzupełniona, w przeciwnym razie imię i nazwisko.
 * To ta sama reguła, którą stosuje backend dla `displayName` (`ClientMapper.displayName`) - nie tworzymy
 * nowego rozróżnienia firm i osób prywatnych.
 */
export function getClientName(
  client: Pick<Client, 'companyName' | 'firstName' | 'lastName'>,
): string {
  if (hasText(client.companyName)) {
    return client.companyName.trim();
  }
  const fullName = [client.firstName, client.lastName].filter(hasText).join(' ').trim();
  return fullName || EMPTY_VALUE;
}

/** Osoba kontaktowa firmy (imię i nazwisko podane obok nazwy firmy); `null` dla osób prywatnych. */
export function getContactPerson(client: Client): string | null {
  if (!hasText(client.companyName)) {
    return null;
  }
  const fullName = [client.firstName, client.lastName].filter(hasText).join(' ').trim();
  return fullName || null;
}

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

/** Data w formacie `dd.MM.yyyy` (strefa Europe/Warsaw, jak filtry dat w backendzie). */
export function formatDate(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  return Number.isNaN(date.getTime()) ? EMPTY_VALUE : DATE_FORMAT.format(date);
}

/** Tytuł adresu z nazwą nadaną przez użytkownika: "Adres", "Adres 2", "Adres 1 – Siedziba główna". */
export function getAddressTitle(addresses: readonly ClientAddress[], index: number): string {
  const number = addresses.length > 1 ? ` ${index + 1}` : '';
  const label = addresses[index]?.label;
  return `Adres${number}${hasText(label) ? ` – ${label}` : ''}`;
}

/** "Długa 12/4" */
export function formatStreet(address: ClientAddress): string {
  const number = hasText(address.apartmentNumber)
    ? `${address.buildingNumber}/${address.apartmentNumber}`
    : address.buildingNumber;
  return `${address.street} ${number}`.trim();
}

/** "31-147 Kraków" */
export function formatCity(address: ClientAddress): string {
  return `${address.postalCode} ${address.city}`.trim();
}
