import type { SelectOption } from '@/components/ui/FormField';
import type { StatusTone } from '@/components/ui/StatusBadge';
import {
  PROJECT_STATUSES,
  type PersonRef,
  type Project,
  type ProjectClient,
  type ProjectContractStatus,
  type ProjectOfferStatus,
  type ProjectStatus,
  type ProjectTaskStatus,
} from './types';

/** Etykiety statusów - takie jak na zakładkach listy projektów (projekt graficzny). */
const STATUS_LABELS: Readonly<Record<ProjectStatus, string>> = {
  PENDING: 'Oczekujące',
  TO_MEASURE: 'Do pomiaru',
  IN_PRODUCTION: 'Produkcja',
  TO_PAY: 'Do zapłaty',
  COMPLETED: 'Zakończone',
};

/**
 * Kolory kropek statusu z projektu graficznego: oczekujące - pomarańczowy, do pomiaru - niebieski,
 * produkcja - zielony, do zapłaty - czerwony, zakończone - szary.
 */
export const STATUS_TONES: Readonly<Record<ProjectStatus, StatusTone>> = {
  PENDING: 'warning',
  TO_MEASURE: 'info',
  IN_PRODUCTION: 'success',
  TO_PAY: 'danger',
  COMPLETED: 'neutral',
};

/** Nieznaną wartość (np. z nowszej wersji backendu) pokazujemy bez zmian. */
export function getStatusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function getStatusTone(status: ProjectStatus): StatusTone {
  return STATUS_TONES[status] ?? 'neutral';
}

export const STATUS_OPTIONS: readonly SelectOption[] = PROJECT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const OFFER_STATUS_LABELS: Readonly<Record<ProjectOfferStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  ACCEPTED: 'Zaakceptowana',
  REJECTED: 'Odrzucona',
};

export function getOfferStatusLabel(status: ProjectOfferStatus): string {
  return OFFER_STATUS_LABELS[status] ?? status;
}

const CONTRACT_STATUS_LABELS: Readonly<Record<ProjectContractStatus, string>> = {
  DRAFT: 'Szkic',
  SENT: 'Wysłana',
  SIGNED: 'Podpisana',
};

export function getContractStatusLabel(status: ProjectContractStatus): string {
  return CONTRACT_STATUS_LABELS[status] ?? status;
}

export const TASK_STATUS_LABELS: Readonly<Record<ProjectTaskStatus, string>> = {
  TO_DO: 'Do zrobienia',
  IN_PROGRESS: 'W trakcie',
  DONE: 'Zakończone',
};

/** Kolory jak w module Zadania. */
export const TASK_STATUS_TONES: Readonly<Record<ProjectTaskStatus, StatusTone>> = {
  TO_DO: 'success',
  IN_PROGRESS: 'warning',
  DONE: 'neutral',
};

const AMOUNT_FORMAT = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });

/** Kwota w złotych, np. `12 500,00 zł`. */
export function formatAmount(amount: number): string {
  return AMOUNT_FORMAT.format(amount);
}

const TIME_ZONE = 'Europe/Warsaw';

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

const TIME_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

const DAY_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

const DAY_KEY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: TIME_ZONE,
});

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Instant -> `dd.MM.yyyy, HH:mm` (czas polski). */
export function formatDateTime(iso: string): string {
  const date = toDate(iso);
  return date ? DATE_TIME_FORMAT.format(date) : '—';
}

/** Instant -> `HH:mm` (czas polski). */
export function formatTime(iso: string): string {
  const date = toDate(iso);
  return date ? TIME_FORMAT.format(date) : '';
}

/** Dzień (`yyyy-MM-dd`, czas polski) - do grupowania wiadomości czatu. */
export function toDayKey(iso: string): string {
  const date = toDate(iso);
  return date ? DAY_KEY_FORMAT.format(date) : '';
}

/** Nagłówek dnia na czacie: "Dzisiaj", "Wczoraj" albo pełna data. */
export function formatDayLabel(iso: string, now: Date = new Date()): string {
  const date = toDate(iso);
  if (!date) {
    return '';
  }
  const key = DAY_KEY_FORMAT.format(date);
  if (key === DAY_KEY_FORMAT.format(now)) {
    return 'Dzisiaj';
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === DAY_KEY_FORMAT.format(yesterday)) {
    return 'Wczoraj';
  }
  return DAY_FORMAT.format(date);
}

/** Dzisiejsza data w Polsce jako `yyyy-MM-dd`. */
export function today(): string {
  return DAY_KEY_FORMAT.format(new Date());
}

/** Liczba dni od dzisiaj do terminu (`yyyy-MM-dd`); ujemna - termin minął. */
export function daysUntil(isoDate: string, from: string = today()): number {
  const day = 24 * 60 * 60 * 1000;
  return Math.round((Date.parse(isoDate) - Date.parse(from)) / day);
}

export function getPersonName(person: Pick<PersonRef, 'firstName' | 'lastName'>): string {
  return `${person.firstName} ${person.lastName}`.trim();
}

/** "ul. Granitowa 12/3" - ulica z numerem budynku i lokalu. */
export function formatStreetLine(project: Project): string {
  const number = project.installationApartmentNumber
    ? `${project.installationBuildingNumber}/${project.installationApartmentNumber}`
    : project.installationBuildingNumber;
  return `${project.installationStreet} ${number}`.trim();
}

/** "00-001 Warszawa". */
export function formatCityLine(project: Project): string {
  return `${project.installationPostalCode} ${project.installationCity}`.trim();
}

/** Klienci do pola wyboru; przy powtarzającej się nazwie dodajemy e-mail, żeby dało się ich odróżnić. */
export function toClientOptions(clients: readonly ProjectClient[]): SelectOption[] {
  const counts = new Map<string, number>();
  for (const { displayName } of clients) {
    counts.set(displayName, (counts.get(displayName) ?? 0) + 1);
  }
  return clients.map(({ id, displayName, email, active }) => {
    const name = (counts.get(displayName) ?? 0) > 1 ? `${displayName} (${email})` : displayName;
    return { value: String(id), label: active ? name : `${name} – nieaktywny` };
  });
}
