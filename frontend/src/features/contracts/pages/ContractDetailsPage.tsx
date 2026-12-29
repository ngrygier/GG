import { useLocation, useNavigate, useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { contractEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/utils/format';
import { parseEntityId } from '@/utils/entityId';
import { ContractDetails } from '../components/ContractDetails';
import { ContractDetailState } from '../components/ContractDetailState';
import { ContractStatusActions } from '../components/ContractStatusActions';
import { ContractStatusBadge } from '../components/ContractStatusBadge';
import { useContract } from '../hooks/useContracts';
import { getListBackTarget, type ContractsNavigationState } from '../navigation';
import styles from './ContractPage.module.scss';

/**
 * Szczegóły umowy (`GET /api/contracts/{id}`): etap procesu Oferta -> Umowa -> Projekt, podsumowanie,
 * oferta źródłowa, klient i realizacja. Zmiana statusu tutaj, edycja pól i usuwanie na osobnej stronie.
 */
export function ContractDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.CONTRACT_UPDATE);

  const contractId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const contractQuery = useContract(contractId);
  // Po odświeżeniu umowa mogła zniknąć (404) - nie pokazujemy wtedy danych z cache.
  const isGone = isApiError(contractQuery.error) && contractQuery.error.isNotFound;
  const contract = isGone ? undefined : contractQuery.data;

  const openEdit = () => {
    if (contract) {
      const state: ContractsNavigationState = { from: backTo, fromDetails: true };
      navigate(contractEditPath(contract.id), { state });
    }
  };

  return (
    <>
      {canEdit && (
        <PageActions>
          {contract && (
            <ContractStatusActions
              contract={contract}
              onGone={() => void contractQuery.refetch()}
            />
          )}
          <Button variant="ghost" disabled={!contract} onClick={openEdit}>
            Edytuj umowę
          </Button>
        </PageActions>
      )}

      <Card grow className={styles.card}>
        <BackLink to={backTo}>Powrót do listy umów</BackLink>
        {contract ? (
          <>
            <header className={styles.header}>
              <h1 className={styles.number}>{contract.contractNumber}</h1>
              <ContractStatusBadge status={contract.status} />
              {contract.signedDate && (
                <span className={styles.meta}>Podpisana {formatDate(contract.signedDate)}</span>
              )}
            </header>
            <ContractDetails contract={contract} />
          </>
        ) : (
          <ContractDetailState
            isInvalidId={contractId === null}
            error={contractQuery.error}
            onRetry={() => void contractQuery.refetch()}
          />
        )}
      </Card>
    </>
  );
}
