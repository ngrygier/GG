import { useLocation, useNavigate, useParams } from 'react-router';
import { contractPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { parseEntityId } from '@/utils/entityId';
import { ContractDetailState } from '../components/ContractDetailState';
import { ContractForm } from '../components/ContractForm';
import { DeleteContractSection } from '../components/DeleteContractSection';
import {
  toContractRequest,
  toFormValues,
  toSubmitFailure,
  type ContractFormValues,
} from '../contractForm';
import { useContract, useUpdateContract } from '../hooks/useContracts';
import { getListBackTarget, isFromDetails, type ContractsNavigationState } from '../navigation';
import type { Contract } from '../types';
import styles from './ContractPage.module.scss';

/**
 * Edycja umowy (`PUT /api/contracts/{id}` - pełny stan, z bieżącym projektem) i usuwanie (`DELETE`,
 * tylko z `CONTRACT_DELETE`).
 */
export function ContractEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { session } = useAuth();
  const canDelete = hasPermission(session, Permissions.CONTRACT_DELETE);

  const contractId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const detailsState: ContractsNavigationState = { from: backTo };
  const contractQuery = useContract(contractId);
  const updateContract = useUpdateContract();
  const contract = contractQuery.data;

  /** Krok wstecz, jeśli edycję otwarto ze szczegółów (bez dublowania wpisów w historii). */
  const returnToDetails = (targetId: number) => {
    if (isFromDetails(location.state)) {
      navigate(-1);
    } else {
      navigate(contractPath(targetId), { replace: true, state: detailsState });
    }
  };

  const save = async (current: Contract, values: ContractFormValues) => {
    try {
      await updateContract.mutateAsync({
        id: current.id,
        request: toContractRequest(values, current),
      });
      showToast('Umowa została zapisana.');
      returnToDetails(current.id);
      return undefined;
    } catch (error) {
      return toSubmitFailure(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      {contractId !== null && (
        <BackLink to={contractPath(contractId)} state={detailsState}>
          Powrót do umowy
        </BackLink>
      )}
      {contract ? (
        <>
          <h1 className={styles.title}>Edycja umowy</h1>
          <ContractForm
            key={contract.id}
            contract={contract}
            initialValues={toFormValues(contract)}
            onSubmit={(values) => save(contract, values)}
            onCancel={() => returnToDetails(contract.id)}
          />
          {canDelete && (
            <DeleteContractSection
              contract={contract}
              onDeleted={(gone) => {
                if (!gone) {
                  showToast('Umowa została usunięta.');
                }
                navigate(backTo, { replace: true });
              }}
            />
          )}
        </>
      ) : (
        <ContractDetailState
          isInvalidId={contractId === null}
          error={contractQuery.error}
          onRetry={() => void contractQuery.refetch()}
        />
      )}
    </Card>
  );
}
