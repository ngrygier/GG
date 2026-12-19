import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import type {
  Client,
  ClientAddress,
  ClientAddressRequest,
  ClientCreateRequest,
  ClientUpdateRequest,
} from './types';

/**
 * Model formularza klienta, walidacja i budowa żądań API.
 * Reguły i limity są dokładnie takie jak w backendzie (`ClientCreateRequestDTO`, `ClientAddressRequestDTO`,
 * `@PhoneNumber`), żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */

/** Limity długości z adnotacji `@Size` w DTO backendu oraz `ClientCreateRequestDTO.MAX_ADDRESSES`. */
export const CLIENT_LIMITS = {
  firstName: 50,
  lastName: 50,
  companyName: 150,
  email: 100,
  phoneNumber: 20,
  addressLabel: 50,
  street: 100,
  buildingNumber: 10,
  apartmentNumber: 10,
  postalCode: 10,
  city: 100,
  addresses: 10,
} as const;

/** Rodzaj klienta w formularzu - tylko układ pól; backend sam wylicza typ z `companyName`. */
export type ClientKind = 'INDIVIDUAL' | 'COMPANY';

export interface AddressFormValues {
  /** Stabilny klucz listy w React (nie jest wysyłany do API). */
  key: string;
  label: string;
  street: string;
  buildingNumber: string;
  apartmentNumber: string;
  postalCode: string;
  city: string;
}

export type AddressFieldName = Exclude<keyof AddressFormValues, 'key'>;

export interface ClientFormValues {
  kind: ClientKind;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phoneNumber: string;
  addresses: AddressFormValues[];
}

/** Błędy pól. Klucze jak w odpowiedzi 400 backendu, np. `email`, `addresses[0].street`. */
export type ClientFormErrors = Record<string, string>;

export interface ClientFormSubmitResult {
  fieldErrors?: ClientFormErrors;
  formError?: string;
}

let addressKeySequence = 0;

export function createEmptyAddress(): AddressFormValues {
  addressKeySequence += 1;
  return {
    key: `address-${addressKeySequence}`,
    label: '',
    street: '',
    buildingNumber: '',
    apartmentNumber: '',
    postalCode: '',
    city: '',
  };
}

/** Zapisany adres -> wartości formularza edycji (wszystkie pola, razem z nazwą). */
export function toAddressFormValues(address: ClientAddress): AddressFormValues {
  return {
    key: `saved-${address.id}`,
    label: address.label ?? '',
    street: address.street,
    buildingNumber: address.buildingNumber,
    apartmentNumber: address.apartmentNumber ?? '',
    postalCode: address.postalCode,
    city: address.city,
  };
}

export function createEmptyClientForm(): ClientFormValues {
  return {
    kind: 'INDIVIDUAL',
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phoneNumber: '',
    addresses: [],
  };
}

/** Klucz błędu pola adresu - taki sam format jak w błędach walidacji Springa (`addresses[0].street`). */
export function addressErrorKey(index: number, field: AddressFieldName): string {
  return `addresses[${index}].${field}`;
}

export function isAddressErrorKey(key: string): boolean {
  return key.startsWith('addresses[');
}

const REQUIRED = 'To pole jest wymagane.';
const tooLong = (max: number) => `Maksymalnie ${max} znaków.`;

/** Te same znaki co `PhoneNumberValidator.ALLOWED` i ten sam zakres cyfr (6-15, jak E.164). */
const PHONE_ALLOWED = /^\s*\+?[0-9 ()-]+$/;
const PHONE_MIN_DIGITS = 6;
const PHONE_MAX_DIGITS = 15;
/** Minimalna kontrola formatu - pełną walidację (`@Email`) wykonuje backend. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

function checkText(
  errors: ClientFormErrors,
  key: string,
  value: string,
  max: number,
  required: boolean,
): void {
  const trimmed = value.trim();
  if (required && trimmed === '') {
    errors[key] = REQUIRED;
  } else if (trimmed.length > max) {
    errors[key] = tooLong(max);
  }
}

function validatePhone(errors: ClientFormErrors, value: string): void {
  const trimmed = value.trim();
  if (trimmed === '') {
    errors.phoneNumber = REQUIRED;
    return;
  }
  if (trimmed.length > CLIENT_LIMITS.phoneNumber) {
    errors.phoneNumber = tooLong(CLIENT_LIMITS.phoneNumber);
    return;
  }
  if (!PHONE_ALLOWED.test(trimmed)) {
    errors.phoneNumber = 'Dozwolone są cyfry, spacje, myślniki, nawiasy i znak + na początku.';
    return;
  }
  const digits = trimmed.replace(/\D/g, '').length;
  if (digits < PHONE_MIN_DIGITS || digits > PHONE_MAX_DIGITS) {
    errors.phoneNumber = `Numer musi mieć od ${PHONE_MIN_DIGITS} do ${PHONE_MAX_DIGITS} cyfr.`;
  }
}

/** Walidacja jednego adresu; klucze błędów jak w odpowiedzi 400 endpointów adresów (np. `street`). */
export function validateAddress(address: AddressFormValues): ClientFormErrors {
  const errors: ClientFormErrors = {};
  const check = (field: AddressFieldName, max: number, required: boolean) =>
    checkText(errors, field, address[field], max, required);

  check('label', CLIENT_LIMITS.addressLabel, false);
  check('street', CLIENT_LIMITS.street, true);
  check('buildingNumber', CLIENT_LIMITS.buildingNumber, true);
  check('apartmentNumber', CLIENT_LIMITS.apartmentNumber, false);
  check('postalCode', CLIENT_LIMITS.postalCode, true);
  check('city', CLIENT_LIMITS.city, true);
  return errors;
}

export function validateClientForm(values: ClientFormValues): ClientFormErrors {
  const errors: ClientFormErrors = {};
  const isCompany = values.kind === 'COMPANY';

  // Reguła backendu (`ClientNameRule`): nazwa firmy ALBO imię i nazwisko. Przy firmie imię i nazwisko to
  // opcjonalna osoba kontaktowa; przy osobie prywatnej nazwa firmy nie jest wysyłana.
  if (isCompany) {
    checkText(errors, 'companyName', values.companyName, CLIENT_LIMITS.companyName, true);
  }
  checkText(errors, 'firstName', values.firstName, CLIENT_LIMITS.firstName, !isCompany);
  checkText(errors, 'lastName', values.lastName, CLIENT_LIMITS.lastName, !isCompany);

  checkText(errors, 'email', values.email, CLIENT_LIMITS.email, true);
  if (!errors.email && !EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Podaj poprawny adres e-mail.';
  }

  validatePhone(errors, values.phoneNumber);

  if (values.addresses.length > CLIENT_LIMITS.addresses) {
    errors.addresses = `Klient może mieć maksymalnie ${CLIENT_LIMITS.addresses} adresów.`;
  }
  values.addresses.forEach((address, index) => {
    for (const [field, message] of Object.entries(validateAddress(address))) {
      errors[addressErrorKey(index, field as AddressFieldName)] = message;
    }
  });

  return errors;
}

const optional = (value: string): string | null => value.trim() || null;

/** Pełny adres do `POST` / `PUT` - zawsze z nazwą, bo PUT zastępuje cały adres (pusta nazwa = wyczyszczenie). */
export function toAddressRequest(address: AddressFormValues): ClientAddressRequest {
  return {
    label: optional(address.label),
    street: address.street.trim(),
    buildingNumber: address.buildingNumber.trim(),
    apartmentNumber: optional(address.apartmentNumber),
    postalCode: address.postalCode.trim(),
    city: address.city.trim(),
  };
}

/**
 * Body `POST /api/clients`. Osoba prywatna: bez nazwy firmy. Firma: imię i nazwisko opcjonalne (osoba kontaktowa).
 * Status zawsze `false` - nie jest wybierany w formularzu (zob. `ClientCreateRequest.active`).
 */
export function toCreateRequest(values: ClientFormValues): ClientCreateRequest {
  return {
    ...toClientDataRequest(values),
    addresses: values.addresses.map(toAddressRequest),
    active: false,
    designerId: null,
  };
}

/** Dane wspólne dla dodawania i edycji: nazwa (osoba albo firma) i kontakt. */
function toClientDataRequest(values: ClientFormValues) {
  const isCompany = values.kind === 'COMPANY';
  return {
    firstName: isCompany ? optional(values.firstName) : values.firstName.trim(),
    lastName: isCompany ? optional(values.lastName) : values.lastName.trim(),
    // Zmiana firmy na osobę prywatną czyści nazwę firmy (PUT: pominięte pole = wyczyszczenie).
    companyName: isCompany ? values.companyName.trim() : null,
    email: values.email.trim(),
    phoneNumber: values.phoneNumber.trim(),
  };
}

/**
 * Body `PUT /api/clients/{id}`. `active` nie pochodzi z formularza - to bieżący status klienta z backendu,
 * wymagany przez PUT (status nie jest edytowany ręcznie). Tak samo `designerId` - bez niego PUT usunąłby
 * projektanta przy każdej edycji.
 */
export function toUpdateRequest(
  values: ClientFormValues,
  currentActive: boolean,
  currentDesignerId: number | null,
): ClientUpdateRequest {
  return { ...toClientDataRequest(values), active: currentActive, designerId: currentDesignerId };
}

/** Dane klienta z API -> wartości formularza edycji (adresy są edytowane osobno). */
export function toFormValues(client: Client): ClientFormValues {
  return {
    kind: client.companyName?.trim() ? 'COMPANY' : 'INDIVIDUAL',
    firstName: client.firstName ?? '',
    lastName: client.lastName ?? '',
    companyName: client.companyName ?? '',
    email: client.email,
    phoneNumber: client.phoneNumber,
    addresses: [],
  };
}

/** Błędy pól z odpowiedzi 400 -> błędy formularza (reguła `nameProvided` trafia do pól nazwy). */
function mapServerFieldErrors(
  fieldErrors: Readonly<Record<string, string>>,
  kind: ClientKind,
): ClientFormErrors {
  const { nameProvided, ...rest } = fieldErrors;
  const errors: ClientFormErrors = { ...rest };
  if (nameProvided) {
    if (kind === 'COMPANY') {
      errors.companyName = 'Podaj nazwę firmy.';
    } else {
      errors.firstName ??= 'Podaj imię i nazwisko.';
      errors.lastName ??= 'Podaj imię i nazwisko.';
    }
  }
  return errors;
}

/** Komunikat ogólny, gdy formularz ma błędy pól (z walidacji w przeglądarce albo z odpowiedzi 400). */
export const VALIDATION_SUMMARY = 'Popraw zaznaczone pola i spróbuj ponownie.';

/** Wynik nieudanego zapisu do pokazania w formularzu: błędy pól (400) albo komunikat ogólny. */
export function toSubmitResult(error: unknown, kind: ClientKind): ClientFormSubmitResult {
  if (isApiError(error) && Object.keys(error.fieldErrors).length > 0) {
    return {
      fieldErrors: mapServerFieldErrors(error.fieldErrors, kind),
      formError: VALIDATION_SUMMARY,
    };
  }
  // Dla błędów 4xx backend podaje przyczynę w `detail` (po angielsku) - dokładamy ją do polskiego komunikatu.
  const detail = getErrorDetail(error);
  const message = getErrorMessage(error);
  const withDetail = detail && isApiError(error) && error.isClientError;
  return { formError: withDetail ? `${message} ${detail}` : message };
}
