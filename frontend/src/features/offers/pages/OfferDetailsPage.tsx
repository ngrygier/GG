import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { FilePen, FilePlus } from 'lucide-react';
import { isApiError } from '@/api/ApiError';
import { contractPath, offerEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { formatDate } from '@/utils/format';
import { parseEntityId } from '@/utils/entityId';
import { CreateContractDialog } from '../components/CreateContractDialog';
import { OfferAttachmentsSection } from '../components/OfferAttachmentsSection';
import { OfferDetails } from '../components/OfferDetails';
import { OfferDetailState } from '../components/OfferDetailState';
import { OfferStatusActions } from '../components/OfferStatusActions';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { useOfferContract } from '../hooks/useOfferContract';
import { useOffer } from '../hooks/useOffers';
import { getListBackTarget, type OffersNavigationState } from '../navigation';
import styles from './OfferPage.module.scss';

/**
 * Szczegóły oferty (`GET /api/offers/{id}`): podsumowanie, przedmiot, klient, załączniki, zmiana statusu
 * i umowa z zaakceptowanej oferty. Edycja pól i usuwanie są na osobnej stronie.
 */
export function OfferDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.OFFER_UPDATE);
  const canReadContracts = hasPermission(session, Permissions.CONTRACT_READ);
  const canCreateContract = hasPermission(session, Permissions.CONTRACT_CREATE);
  const [contractDialogOpen, setContractDialogOpen] = useState(false);

  const offerId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const offerQuery = useOffer(offerId);
  // Po odświeżeniu oferta mogła zniknąć (404) - nie pokazujemy wtedy danych z cache.
  const isGone = isApiError(offerQuery.error) && offerQuery.error.isNotFound;
  const offer = isGone ? undefined : offerQuery.data;

  // Powiązaną umowę da się ustalić tylko z `CONTRACT_READ`.
  const contractQuery = useOfferContract(offerId ?? 0, canReadContracts && offerId !== null);
  const contract = canReadContracts ? contractQuery.data : undefined;
  const isAccepted = offer?.status === 'ACCEPTED';
  // Przycisk "Utwórz umowę" dopiero, gdy wiadomo, że umowy jeszcze nie ma.
  const showCreateContract =
    isAccepted && canCreateContract && (!canReadContracts || contractQuery.data === null);

  const openEdit = () => {
    if (offer) {
      const state: OffersNavigationState = { from: backTo, fromDetails: true };
      navigate(offerEditPath(offer.id), { state });
    }
  };

  return (
    <>
      <PageActions>
        {offer && canEdit && <OfferStatusActions offer={offer} hasContract={Boolean(contract)} />}
        {offer && contract && (
          <Button
            variant="dark"
            icon={<FilePen size={14} strokeWidth={2} />}
            onClick={() => navigate(contractPath(contract.id))}
          >
            Przejdź do umowy
          </Button>
        )}
        {offer && showCreateContract && (
          <Button
            variant="dark"
            icon={<FilePlus size={14} strokeWidth={2} />}
            onClick={() => setContractDialogOpen(true)}
          >
            Utwórz umowę
          </Button>
        )}
        {canEdit && (
          <Button disabled={!offer} onClick={openEdit}>
            Edytuj ofertę
          </Button>
        )}
      </PageActions>

      <Card grow className={styles.card}>
        <BackLink to={backTo}>Powrót do listy ofert</BackLink>
        {offer ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.number}>{offer.offerNumber}</h1>
              <OfferStatusBadge status={offer.status} />
              <span className={styles.meta}>Złożona {formatDate(offer.offerDate)}</span>
            </header>
            <OfferDetails offer={offer} contract={contract} />
            <OfferAttachmentsSection offerId={offer.id} />

            <CreateContractDialog
              open={contractDialogOpen}
              offer={offer}
              onClose={() => setContractDialogOpen(false)}
              onCreated={(created) => {
                setContractDialogOpen(false);
                showToast(`Umowa ${created.contractNumber} została utworzona.`);
                // Kolejny etap procesu - od razu szczegóły nowej umowy (wymagają `CONTRACT_READ`).
                if (canReadContracts) {
                  navigate(contractPath(created.id));
                }
              }}
              onConflict={() => {
                void offerQuery.refetch();
                void contractQuery.refetch();
              }}
            />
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
