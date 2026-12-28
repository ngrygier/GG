import { useLocation, useNavigate, useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { offerEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { parseEntityId } from '@/utils/entityId';
import { OfferDetails } from '../components/OfferDetails';
import { OfferDetailState } from '../components/OfferDetailState';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { useOffer } from '../hooks/useOffers';
import { getListBackTarget, type OffersNavigationState } from '../navigation';
import styles from './OfferPage.module.scss';

/** Szczegóły oferty (`GET /api/offers/{id}`) - widok tylko do odczytu; edycja i usuwanie na osobnej stronie. */
export function OfferDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.OFFER_UPDATE);

  const offerId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const offerQuery = useOffer(offerId);
  // Po odświeżeniu oferta mogła zniknąć (404) - nie pokazujemy wtedy danych z cache.
  const isGone = isApiError(offerQuery.error) && offerQuery.error.isNotFound;
  const offer = isGone ? undefined : offerQuery.data;

  const openEdit = () => {
    if (offer) {
      const state: OffersNavigationState = { from: backTo, fromDetails: true };
      navigate(offerEditPath(offer.id), { state });
    }
  };

  return (
    <>
      <PageActions>
        <Button
          disabled={!canEdit || !offer}
          title={canEdit ? undefined : 'Brak uprawnień do edycji ofert'}
          onClick={openEdit}
        >
          Edytuj ofertę
        </Button>
      </PageActions>

      <Card grow className={styles.card}>
        <BackLink to={backTo}>Powrót do listy ofert</BackLink>
        {offer ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.number}>{offer.offerNumber}</h1>
              <OfferStatusBadge status={offer.status} />
            </header>
            <OfferDetails offer={offer} />
          </>
        ) : (
          <OfferDetailState
            isInvalidId={offerId === null}
            error={offerQuery.error}
            onRetry={() => void offerQuery.refetch()}
          />
        )}
      </Card>
    </>
  );
}
