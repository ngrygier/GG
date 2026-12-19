/**
 * Daty i godziny modułu w strefie Europe/Warsaw - tej samej, w której backend liczy filtry dat,
 * niezależnie od strefy ustawionej w przeglądarce.
 */
const TIME_ZONE = 'Europe/Warsaw';

export const EMPTY_VALUE = '—';

const DATE_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

const PARTS_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
});

function format(formatter: Intl.DateTimeFormat, iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? EMPTY_VALUE : formatter.format(date);
}

/** `dd.MM.yyyy` */
export function formatDate(iso: string): string {
  return format(DATE_FORMAT, iso);
}

/** `dd.MM.yyyy, HH:mm` */
export function formatDateTime(iso: string): string {
  return format(DATE_TIME_FORMAT, iso);
}

/** Chwila z API -> wartość pola `datetime-local` (`yyyy-MM-ddTHH:mm`) w czasie polskim. */
export function toDateTimeInput(iso: string | null): string {
  const date = iso === null ? null : new Date(iso);
  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }
  const parts = Object.fromEntries(
    PARTS_FORMAT.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  const year = (parts.year ?? '').padStart(4, '0');
  return `${year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

const DATE_TIME_INPUT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/**
 * Wartość pola `datetime-local` w czasie polskim -> chwila ISO-8601 dla API. `null`, gdy wartość jest niepoprawna
 * albo taka godzina nie istnieje (przejście na czas letni).
 */
export function fromDateTimeInput(value: string): string | null {
  if (!DATE_TIME_INPUT.test(value)) {
    return null;
  }
  const target = Date.parse(`${value}Z`);
  if (Number.isNaN(target)) {
    return null;
  }
  // Szukamy chwili, która w Polsce wyświetla się jako `value`; drugi krok poprawia okolice zmiany czasu.
  let instant = target;
  for (let step = 0; step < 2; step += 1) {
    const shown = Date.parse(`${toDateTimeInput(new Date(instant).toISOString())}Z`);
    instant += target - shown;
  }
  const iso = new Date(instant).toISOString();
  return toDateTimeInput(iso) === value ? iso : null;
}

/**
 * Chwila do wysłania. Pole pokazuje tylko minuty, więc gdy użytkownik go nie zmienił, zostaje dokładna
 * wartość z backendu.
 */
export function toInstant(value: string, original: string | null): string | null {
  return value === toDateTimeInput(original) ? original : fromDateTimeInput(value);
}

const MIN_YEAR = 1900;

/** Zakres dat przyjmowany przez backend (`SupportedInstants`, `DayRangeValidation`). */
export function isSupportedDate(value: string): boolean {
  return /^\d{4}-/.test(value) && Number(value.slice(0, 4)) >= MIN_YEAR;
}

/** Błąd opcjonalnego pola `datetime-local` albo `undefined`. */
export function validateDateTimeInput(value: string): string | undefined {
  if (value === '') {
    return undefined;
  }
  if (!isSupportedDate(value)) {
    return 'Podaj datę z lat 1900–9999.';
  }
  return fromDateTimeInput(value) === null ? 'Podaj poprawną datę i godzinę.' : undefined;
}
