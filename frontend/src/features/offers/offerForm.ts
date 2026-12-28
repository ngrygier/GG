import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { REQUIRED_MESSAGE, validateText, VALIDATION_SUMMARY } from '@/utils/validation';
import { INVALID_AMOUNT_MESSAGE, parseAmount, toAmountInput } from './amount';
import { OFFER_STATUSES, type Offer, type OfferRequest, type OfferStatus } from './types';

/**
 * Model formularza oferty, walidacja i budowa żądania. Reguły są takie jak w `OfferRequestDTO`
 * i `OfferService.apply`, żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */
export const OFFER_NUMBER_MAX_LENGTH = 50;

/** Nazwy pól jak w `OfferRequestDTO`; wszystkie wartości są tekstem z kontrolek. */
export type OfferFormValues = Record<keyof OfferRequest, string>;

export type OfferFormErrors = Partial<OfferFormValues>;

export interface OfferSubmitFailure {
  fieldErrors?: OfferFormErrors;
  formError: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Europe/Warsaw',
});

/** Dzisiejsza data w Polsce jako `yyyy-MM-dd`. */
function today(): string {
  const parts = Object.fromEntries(
    DATE_PARTS.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Nowa oferta: dzisiejsza data i status "Nowa" jako wartości początkowe - obie można zmienić. */
export function createEmptyOfferForm(): OfferFormValues {
  return {
    clientId: '',
    offerNumber: '',
    offerDate: today(),
    validUntil: '',
    totalAmount: '',
    status: 'NEW',
    description: '',
  };
}

export function toFormValues(offer: Offer): OfferFormValues {
  return {
    clientId: String(offer.clientId),
    offerNumber: offer.offerNumber,
    offerDate: offer.offerDate,
    validUntil: offer.validUntil,
    totalAmount: toAmountInput(offer.totalAmount),
    // Status spoza enumu (kolumna tekstowa) backend by odrzucił - trzeba wybrać poprawny.
    status: OFFER_STATUSES.includes(offer.status) ? offer.status : '',
    description: offer.description ?? '',
  };
}

function validateDate(value: string): string | undefined {
  if (value === '') {
    return REQUIRED_MESSAGE;
  }
  return ISO_DATE.test(value) ? undefined : 'Podaj poprawną datę.';
}

function validateAmount(value: string): string | undefined {
  if (value.trim() === '') {
    return REQUIRED_MESSAGE;
  }
  return parseAmount(value) === null ? INVALID_AMOUNT_MESSAGE : undefined;
}

const DATE_ORDER_MESSAGE = 'Data nie może być wcześniejsza niż data złożenia oferty.';

export function validateOfferForm(values: OfferFormValues): OfferFormErrors {
  const offerDate = validateDate(values.offerDate);
  let validUntil = validateDate(values.validUntil);
  if (!offerDate && !validUntil && values.validUntil < values.offerDate) {
    validUntil = DATE_ORDER_MESSAGE;
  }
  const errors: OfferFormErrors = {
    clientId: values.clientId === '' ? 'Wybierz klienta.' : undefined,
    offerNumber: validateText(values.offerNumber, OFFER_NUMBER_MAX_LENGTH, true),
    offerDate,
    validUntil,
    totalAmount: validateAmount(values.totalAmount),
    status: values.status === '' ? 'Wybierz status.' : undefined,
  };
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as OfferFormErrors;
}

/** Body `POST` / `PUT`. Wywoływane po {@link validateOfferForm}, więc wartości są już poprawne. */
export function toOfferRequest(values: OfferFormValues): OfferRequest {
  return {
    clientId: Number(values.clientId),
    offerNumber: values.offerNumber.trim(),
    offerDate: values.offerDate,
    validUntil: values.validUntil,
    totalAmount: parseAmount(values.totalAmount) ?? 0,
    status: values.status as OfferStatus,
    description: values.description.trim() || null,
  };
}

/** Komunikaty `OfferService` z pola `detail`, które dotyczą konkretnego pola formularza. */
const DETAIL_FIELD_ERRORS: readonly (readonly [pattern: RegExp, errors: OfferFormErrors])[] = [
  [/^Offer with this number already exists/, { offerNumber: 'Oferta o tym numerze już istnieje.' }],
  [/^Valid until date cannot be before/, { validUntil: DATE_ORDER_MESSAGE }],
  [/^Client with id .* not found/, { clientId: 'Wybrany klient już nie istnieje.' }],
];

/** Wynik nieudanego zapisu: błędy pól albo komunikat ogólny. */
export function toSubmitFailure(error: unknown): OfferSubmitFailure {
  if (!isApiError(error)) {
    return { formError: getErrorMessage(error) };
  }
  if (Object.keys(error.fieldErrors).length > 0) {
    return { fieldErrors: error.fieldErrors, formError: VALIDATION_SUMMARY };
  }
  const detail = getErrorDetail(error) ?? '';
  const fieldErrors = DETAIL_FIELD_ERRORS.find(([pattern]) => pattern.test(detail))?.[1];
  if (fieldErrors) {
    return { fieldErrors, formError: VALIDATION_SUMMARY };
  }
  if (error.isNotFound) {
    return { formError: 'Ta oferta już nie istnieje. Mogła zostać usunięta przez inną osobę.' };
  }
  if (error.isForbidden) {
    return {
      formError: `${getErrorMessage(error)} Konto może nie mieć powiązanego profilu pracownika.`,
    };
  }
  return { formError: getErrorMessage(error) };
}
