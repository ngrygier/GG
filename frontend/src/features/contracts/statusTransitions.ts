import type { ContractStatus } from './types';

/**
 * Akcje zmiany statusu w szczegółach umowy. Backend (`PATCH /api/contracts/{id}/status`) przyjmuje dowolny
 * status i wymusza jedynie regułę daty podpisania (wymagana dla `SIGNED`, czyszczona dla pozostałych).
 * Kolejność akcji to reguła interfejsu wynikająca z procesu: szkic -> wysłana -> podpisana, z możliwością
 * cofnięcia pomyłki o jeden krok. Dowolny status można nadal ustawić w edycji umowy.
 */
export interface StatusAction {
  status: ContractStatus;
  label: string;
  /** Treść okna potwierdzenia. */
  confirmation: string;
  /** Akcja procesu (wyróżniona) - w odróżnieniu od cofnięcia pomyłki. */
  primary: boolean;
}

const TRANSITIONS: Readonly<Record<ContractStatus, readonly StatusAction[]>> = {
  DRAFT: [
    {
      status: 'SENT',
      label: 'Oznacz jako wysłaną',
      confirmation: 'Umowa zostanie oznaczona jako przekazana klientowi do podpisu.',
      primary: true,
    },
  ],
  SENT: [
    {
      status: 'SIGNED',
      label: 'Oznacz jako podpisaną',
      confirmation: 'Podaj datę podpisania umowy przez klienta.',
      primary: true,
    },
    {
      status: 'DRAFT',
      label: 'Cofnij do szkicu',
      confirmation: 'Umowa wróci do szkiców.',
      primary: false,
    },
  ],
  SIGNED: [
    {
      status: 'SENT',
      label: 'Cofnij podpisanie',
      confirmation: 'Umowa wróci do wysłanych, a data podpisania zostanie wyczyszczona.',
      primary: false,
    },
  ],
};

export function getStatusActions(status: ContractStatus): readonly StatusAction[] {
  return TRANSITIONS[status] ?? [];
}
