import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { CLIENT_LIMITS } from './clientForm';

export interface AddressErrorInfo {
  message: string;
  /** Dane na ekranie są nieaktualne (adres lub klient już nie istnieje, limit adresów) - ponowienie nic nie da. */
  outdated: boolean;
}

/** Komunikat dla nieudanej operacji na `/api/clients/{id}/addresses` (`ClientAddressService`). */
export function describeAddressError(error: unknown): AddressErrorInfo {
  if (isApiError(error) && error.isNotFound) {
    // "Client address with id 5 not found" albo "Client with id 1 not found".
    const isAddress = error.problem.detail?.startsWith('Client address') ?? false;
    return {
      message: isAddress
        ? 'Ten adres nie istnieje - został już usunięty.'
        : 'Ten klient nie istnieje - został już usunięty.',
      outdated: true,
    };
  }
  if (isApiError(error) && error.isConflict && error.problem.detail?.includes('maximum of')) {
    return {
      message: `Klient ma już maksymalną liczbę adresów (${CLIENT_LIMITS.addresses}).`,
      outdated: true,
    };
  }
  return { message: getErrorMessage(error), outdated: false };
}
