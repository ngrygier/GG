import type { OfferStatus } from './types';

/**
 * Akcje zmiany statusu w szczegółach oferty. Backend (`PATCH /api/offers/{id}/status`) przyjmuje dowolny status,
 * więc kolejność wynika z procesu: szkic -> wysłana -> zaakceptowana / odrzucona, z możliwością cofnięcia
 * pomyłki o jeden krok.
 */
export interface StatusAction {
  status: OfferStatus;
  label: string;
  /** Treść okna potwierdzenia. */
  confirmation: string;
}

const TRANSITIONS: Readonly<Record<OfferStatus, readonly StatusAction[]>> = {
  DRAFT: [
    {
      status: 'SENT',
      label: 'Oznacz jako wysłaną',
      confirmation: 'Oferta zostanie oznaczona jako przekazana klientowi. Deadline się nie zmieni.',
    },
  ],
  SENT: [
    {
      status: 'ACCEPTED',
      label: 'Zaakceptowana',
      confirmation: 'Klient zaakceptował ofertę - będzie można utworzyć na jej podstawie umowę.',
    },
    {
      status: 'REJECTED',
      label: 'Odrzucona',
      confirmation: 'Klient odrzucił ofertę.',
    },
    {
      status: 'DRAFT',
      label: 'Cofnij do szkicu',
      confirmation: 'Oferta wróci do szkiców.',
    },
  ],
  ACCEPTED: [
    {
      status: 'SENT',
      label: 'Cofnij do wysłanych',
      confirmation: 'Oferta wróci do wysłanych i będzie znów czekać na decyzję klienta.',
    },
  ],
  REJECTED: [
    {
      status: 'SENT',
      label: 'Cofnij do wysłanych',
      confirmation: 'Oferta wróci do wysłanych i będzie znów czekać na decyzję klienta.',
    },
  ],
};

/**
 * Dostępne akcje dla bieżącego statusu. Oferty, z której powstała umowa, nie cofamy z "Zaakceptowanej" -
 * umowa opiera się na tej decyzji.
 */
export function getStatusActions(
  status: OfferStatus,
  hasContract: boolean,
): readonly StatusAction[] {
  if (status === 'ACCEPTED' && hasContract) {
    return [];
  }
  return TRANSITIONS[status] ?? [];
}
