import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { isApiError } from '@/api/ApiError';
import { clientPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';
import { parseEntityId } from '@/utils/entityId';
import {
  toFormValues,
  toSubmitResult,
  toUpdateRequest,
  type ClientFormValues,
} from '../clientForm';
import { ClientAddressesSection } from '../components/ClientAddressesSection';
import { ClientForm } from '../components/ClientForm';
import { ClientNotFound } from '../components/ClientNotFound';
import { ClientStatusBadge } from '../components/ClientStatusBadge';
import { DeleteClientSection } from '../components/DeleteClientSection';
import { getClientName } from '../format';
import { useClient } from '../hooks/useClient';
import { useUpdateClient } from '../hooks/useUpdateClient';
import { getListBackTarget, isFromProfile, type ClientsNavigationState } from '../navigation';
import styles from './ClientFormPage.module.scss';

/**
 * Edycja danych klienta (`PUT /api/clients/{id}`) i usuwanie (`DELETE`). Status nie jest edytowany - przy zapisie
 * wysyłana jest bieżąca wartość z backendu. Adresy nie są częścią PUT - mają osobną sekcję i endpointy.
 */
export function ClientEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canDelete = hasPermission(session, Permissions.CLIENT_DELETE);

  const clientId = parseEntityId(id);
  const listBackTo = getListBackTarget(location.state);
  const profileState: ClientsNavigationState = { from: listBackTo };

  const clientQuery = useClient(clientId);
  const updateClientMutation = useUpdateClient();
  const client = clientQuery.data;
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  /** Powrót do profilu: krok wstecz, jeśli edycję otwarto z profilu (bez dublowania wpisów w historii). */
  const returnToProfile = (targetId: number) => {
    if (isFromProfile(location.state)) {
      navigate(-1);
    } else {
      navigate(clientPath(targetId), { replace: true, state: profileState });
    }
  };

  const handleSubmit = async (values: ClientFormValues) => {
    const current = clientQuery.data;
    if (!current) {
      return { formError: 'Nie udało się wczytać aktualnych danych klienta. Odśwież stronę.' };
    }
    // Zapis danych klienta opuszcza stronę - niezapisany adres przepadłby bez ostrzeżenia.
    if (isEditingAddress) {
      return { formError: 'Najpierw zapisz lub anuluj zmiany w otwartym adresie.' };
    }
    try {
      await updateClientMutation.mutateAsync({
        id: current.id,
        request: toUpdateRequest(values, current.active, current.designer?.id ?? null),
      });
      returnToProfile(current.id);
      return undefined;
    } catch (error) {
      return toSubmitResult(error, values.kind);
    }
  };

  let content;
  if (clientId === null || (isApiError(clientQuery.error) && clientQuery.error.isNotFound)) {
    content = <ClientNotFound />;
  } else if (client) {
    content = (
      <>
        <header className={styles.header}>
          <h1 className={styles.title}>Edycja klienta</h1>
          <div className={styles.meta}>
            <span>{getClientName(client)}</span>
            <ClientStatusBadge active={client.active} />
          </div>
        </header>
        <ClientForm
          key={client.id}
          initialValues={toFormValues(client)}
          submitLabel="Zapisz zmiany"
          submittingLabel="Zapisywanie…"
          onSubmit={handleSubmit}
          onCancel={() => returnToProfile(client.id)}
        />
        <ClientAddressesSection client={client} onEditingChange={setIsEditingAddress} />
        {canDelete && (
          <DeleteClientSection
            clientId={client.id}
            clientName={getClientName(client)}
            onDeleted={() => navigate(listBackTo, { replace: true })}
          />
        )}
      </>
    );
  } else if (clientQuery.error) {
    content = (
      <StateMessage
        variant="error"
        title={getErrorMessage(clientQuery.error)}
        description={getErrorDetail(clientQuery.error)}
        action={
          <Button variant="ghost" onClick={() => void clientQuery.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else {
    content = <StateMessage variant="loading" title="Ładowanie danych klienta…" />;
  }

  return (
    <Card grow className={styles.card}>
      {clientId !== null && (
        <BackLink to={clientPath(clientId)} state={profileState}>
          Powrót do profilu klienta
        </BackLink>
      )}
      {content}
    </Card>
  );
}
