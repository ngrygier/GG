import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { offerPath } from '@/app/paths';
import { hasRole, Roles } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { parseEntityId } from '@/utils/entityId';
import { DeleteOfferSection } from '../components/DeleteOfferSection';
import { OfferAttachmentsSection } from '../components/OfferAttachmentsSection';
import { OfferDetailState } from '../components/OfferDetailState';
import { OfferForm } from '../components/OfferForm';
import { useOffer, useUpdateOffer } from '../hooks/useOffers';
import {
  getListBackTarget,
  getUploadIssues,
  isFromDetails,
  type OffersNavigationState,
} from '../navigation';
import { toFormValues, toOfferRequest, toSubmitFailure, type OfferFormValues } from '../offerForm';
import styles from './OfferPage.module.scss';

/**
 * Edycja oferty (`PUT /api/offers/{id}`, z bieżącym statusem - zmienia się go w szczegółach), zarządzanie
 * załącznikami (zapisywane od razu) i usuwanie (`DELETE`, tylko właściciel).
 */
export function OfferEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { session } = useAuth();
  // Backend nie ma uprawnienia OFFER_DELETE - usuwanie sprawdza rolę (`hasRole('OWNER')`).
  const canDelete = hasRole(session, Roles.OWNER);

  const offerId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const detailsState: OffersNavigationState = { from: backTo };
  const offerQuery = useOffer(offerId);
  const updateOffer = useUpdateOffer();
  const offer = offerQuery.data;
  // Błędy plików z tworzenia oferty pokazujemy raz - po odświeżeniu strony nie wracają.
  const [initialUploadIssues] = useState(() => getUploadIssues(location.state));
  const hasStateIssues = getUploadIssues(location.state).length > 0;
  useEffect(() => {
    if (hasStateIssues) {
      navigate(location.pathname, {
        replace: true,
        state: { ...(location.state as object), uploadIssues: undefined },
      });
    }
  }, [hasStateIssues, location.pathname, location.state, navigate]);

  /** Krok wstecz, jeśli edycję otwarto ze szczegółów (bez dublowania wpisów w historii). */
  const returnToDetails = (targetId: number) => {
    if (isFromDetails(location.state)) {
      navigate(-1);
    } else {
      navigate(offerPath(targetId), { replace: true, state: detailsState });
    }
  };

  const save = async (targetId: number, values: OfferFormValues) => {
    try {
      await updateOffer.mutateAsync({ id: targetId, request: toOfferRequest(values) });
      showToast('Oferta została zapisana.');
      returnToDetails(targetId);
      return undefined;
    } catch (error) {
      return toSubmitFailure(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      {offerId !== null && (
        <BackLink to={offerPath(offerId)} state={detailsState}>
          Powrót do oferty
        </BackLink>
      )}
      {offer ? (
        <>
          <h1 className={styles.title}>Edycja oferty</h1>
          <OfferForm
            key={offer.id}
            initialValues={toFormValues(offer)}
            submitLabel="Zapisz zmiany"
            statusEditable={false}
            renderExtraSections={() => (
              <OfferAttachmentsSection
                offerId={offer.id}
                editable
                initialIssues={initialUploadIssues}
              />
            )}
            onSubmit={(values) => save(offer.id, values)}
            onCancel={() => returnToDetails(offer.id)}
          />
          {canDelete && (
            <DeleteOfferSection
              offer={offer}
              onDeleted={(gone) => {
                if (!gone) {
                  showToast('Oferta została usunięta.');
                }
                navigate(backTo, { replace: true });
              }}
            />
          )}
        </>
      ) : (
        <OfferDetailState
          isInvalidId={offerId === null}
          error={offerQuery.error}
          onRetry={() => void offerQuery.refetch()}
        />
      )}
    </Card>
  );
}
