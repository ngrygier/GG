import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { offerPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { OfferForm } from '../components/OfferForm';
import { useCreateOffer } from '../hooks/useOffers';
import { getListBackTarget, type OffersNavigationState } from '../navigation';
import {
  createEmptyOfferForm,
  toOfferRequest,
  toSubmitFailure,
  type OfferFormValues,
} from '../offerForm';
import styles from './OfferPage.module.scss';

/** Tworzenie oferty (`POST /api/offers`). Po zapisie - szczegóły nowej oferty. */
export function OfferCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state);
  const createOffer = useCreateOffer();
  const [initialValues] = useState(createEmptyOfferForm);

  const handleSubmit = async (values: OfferFormValues) => {
    try {
      const offer = await createOffer.mutateAsync(toOfferRequest(values));
      const state: OffersNavigationState = { from: backTo };
      showToast('Oferta została utworzona.');
      // replace: "wstecz" ze szczegółów wraca do listy, a nie do wypełnionego formularza.
      navigate(offerPath(offer.id), { replace: true, state });
      return undefined;
    } catch (error) {
      return toSubmitFailure(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy ofert</BackLink>
      <h1 className={styles.title}>Nowa oferta</h1>
      <OfferForm
        initialValues={initialValues}
        submitLabel="Utwórz ofertę"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
