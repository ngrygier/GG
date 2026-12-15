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
