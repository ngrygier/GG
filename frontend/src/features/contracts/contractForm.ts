import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { REQUIRED_MESSAGE, validateText, VALIDATION_SUMMARY } from '@/utils/validation';
import { INVALID_AMOUNT_MESSAGE, parseAmount, toAmountInput } from './amount';
import {
  CONTRACT_STATUSES,
  type Contract,
  type ContractRequest,
  type ContractStatus,
} from './types';

/**
 * Model formularza umowy, walidacja i budowa żądania. Reguły są takie jak w `ContractRequestDTO`
 * i `ContractService.apply`, żeby użytkownik dostał błąd od razu, a nie dopiero z odpowiedzi 400.
 */

/** `@Size(max = 50)` z `ContractRequestDTO.contractNumber`. */
export const CONTRACT_NUMBER_MAX_LENGTH = 50;

/** Pola edytowane w formularzu; `projectId` nie jest edytowane - `PUT` wysyła bieżącą wartość umowy. */
export interface ContractFormValues {
  clientId: string;
  contractNumber: string;
  contractValue: string;
  status: string;
  signedDate: string;
}

export type ContractFormErrors = Partial<ContractFormValues>;

export interface ContractSubmitFailure {
  fieldErrors?: ContractFormErrors;
  formError: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const SIGNED_DATE_REQUIRED_MESSAGE = 'Podaj datę podpisania umowy.';
export const INVALID_DATE_MESSAGE = 'Podaj poprawną datę.';

export function toFormValues(contract: Contract): ContractFormValues {
  return {
    clientId: String(contract.clientId),
    contractNumber: contract.contractNumber,
    contractValue: toAmountInput(contract.contractValue),
    // Status spoza enumu backend by odrzucił - trzeba wybrać poprawny.
    status: CONTRACT_STATUSES.includes(contract.status) ? contract.status : '',
    signedDate: contract.signedDate ?? '',
  };
}

/** Data podpisania - wymagana dla statusu `SIGNED` (`ContractService.applyStatus`). */
export function validateSignedDate(value: string): string | undefined {
  if (value === '') {
    return SIGNED_DATE_REQUIRED_MESSAGE;
  }
  return ISO_DATE.test(value) ? undefined : INVALID_DATE_MESSAGE;
}

function validateAmount(value: string): string | undefined {
  if (value.trim() === '') {
    return REQUIRED_MESSAGE;
  }
  return parseAmount(value) === null ? INVALID_AMOUNT_MESSAGE : undefined;
}

export function validateContractForm(values: ContractFormValues): ContractFormErrors {
  const errors: ContractFormErrors = {
    clientId: values.clientId === '' ? 'Wybierz klienta.' : undefined,
    contractNumber: validateText(values.contractNumber, CONTRACT_NUMBER_MAX_LENGTH, true),
    contractValue: validateAmount(values.contractValue),
    status: values.status === '' ? 'Wybierz status.' : undefined,
    signedDate: values.status === 'SIGNED' ? validateSignedDate(values.signedDate) : undefined,
  };
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as ContractFormErrors;
}

/**
 * Body `PUT` - komplet pól, bo `PUT` zastępuje cały obiekt. Klient umowy z oferty i projekt są przepisywane
 * z bieżącej umowy; data podpisania jest wysyłana tylko dla `SIGNED` (dla pozostałych statusów jest czyszczona).
 */
export function toContractRequest(values: ContractFormValues, contract: Contract): ContractRequest {
  const status = values.status as ContractStatus;
  return {
    clientId: isClientLocked(contract) ? contract.clientId : Number(values.clientId),
    projectId: contract.projectId,
    contractNumber: values.contractNumber.trim(),
    signedDate: status === 'SIGNED' ? values.signedDate : null,
    contractValue: parseAmount(values.contractValue) ?? 0,
    status,
  };
}

/**
 * Klienta nie można zmienić w umowie z oferty (`ContractService.apply` - 400) ani w umowie z projektem
 * (projekt musi należeć do klienta umowy).
 */
export function isClientLocked(contract: Contract): boolean {
  return contract.offerId !== null || contract.projectId !== null;
}

/** Komunikaty `ContractService` z pola `detail`, które dotyczą konkretnego pola formularza. */
const DETAIL_FIELD_ERRORS: readonly (readonly [pattern: RegExp, errors: ContractFormErrors])[] = [
  [
    /^Contract with this number already exists/,
    { contractNumber: 'Umowa o tym numerze już istnieje.' },
  ],
  [/^signedDate is required/, { signedDate: SIGNED_DATE_REQUIRED_MESSAGE }],
  [/^Client with id .* not found/, { clientId: 'Wybrany klient już nie istnieje.' }],
  [/^Project belongs to another client/, { clientId: 'Projekt umowy należy do innego klienta.' }],
];

/** Komunikaty `detail` bez konkretnego pola. */
const DETAIL_FORM_ERRORS: readonly (readonly [pattern: RegExp, message: string])[] = [
  [
    /^Client of a contract created from an offer cannot be changed/,
    'Klienta umowy utworzonej z oferty nie można zmienić.',
  ],
  [/^Project already has a contract/, 'Projekt tej umowy jest już powiązany z inną umową.'],
  [/^Project with id .* not found/, 'Projekt powiązany z umową już nie istnieje.'],
];

/** Wynik nieudanego zapisu (`PUT` albo `PATCH`): błędy pól albo komunikat ogólny. */
export function toSubmitFailure(error: unknown): ContractSubmitFailure {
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
  const formError = DETAIL_FORM_ERRORS.find(([pattern]) => pattern.test(detail))?.[1];
  if (formError) {
    return { formError };
  }
  if (error.isNotFound) {
    return { formError: 'Ta umowa już nie istnieje. Mogła zostać usunięta przez inną osobę.' };
  }
  if (error.isConflict) {
    // Np. równoczesny zapis tego samego numeru - zatrzymany przez ograniczenie unique w bazie.
    return {
      formError:
        'Nie udało się zapisać umowy, ponieważ koliduje z innymi danymi (np. numer został właśnie zajęty). Odśwież dane i spróbuj ponownie.',
    };
  }
  return { formError: getErrorMessage(error) };
}
