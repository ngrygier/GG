import { useLocation, useNavigate, useParams } from 'react-router';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { isApiError } from '@/api/ApiError';
import { clientEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';
import { parseEntityId } from '@/utils/entityId';
import { formatDate } from '@/utils/format';
import { ClientContactSection } from '../components/ClientContactSection';
import { ClientNotFound } from '../components/ClientNotFound';
import { ClientStatusBadge } from '../components/ClientStatusBadge';
import { getClientName } from '../format';
import { useClient } from '../hooks/useClient';
import { getListBackTarget, type ClientsNavigationState } from '../navigation';
import styles from './ClientProfilePage.module.scss';

/** Profil klienta (`GET /api/clients/{id}`) - widok tylko do odczytu; edycja i usuwanie na osobnej stronie. */
export function ClientProfilePage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.CLIENT_UPDATE);

  const clientId = parseEntityId(id);
  const listBackTo = getListBackTarget(location.state);
  const clientQuery = useClient(clientId);
  const client = clientQuery.data;

  const openEdit = () => {
    if (client) {
      const state: ClientsNavigationState = { from: listBackTo, fromProfile: true };
      navigate(clientEditPath(client.id), { state });
    }
  };

  let content;
  if (clientId === null || (isApiError(clientQuery.error) && clientQuery.error.isNotFound)) {
    content = <ClientNotFound />;
  } else if (client) {
    content = (
      <>
        <header className={styles.header}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>{getClientName(client)}</h1>
            <ClientStatusBadge active={client.active} />
          </div>
          <p className={styles.since}>Klient od {formatDate(client.createdAt)}</p>
          <p className={styles.since}>
            {client.activeSince ? `Aktywny od ${formatDate(client.activeSince)}` : 'Brak projektów'}
          </p>
        </header>
        <ClientContactSection client={client} />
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
    <>
      <PageActions>
        <Button
          disabled={!canEdit || !client}
          title={canEdit ? undefined : 'Brak uprawnień do edycji klientów'}
          onClick={openEdit}
        >
          Edytuj klienta
        </Button>
      </PageActions>

      <Card grow className={styles.card}>
        <BackLink to={listBackTo}>Powrót do listy klientów</BackLink>
        {content}
      </Card>
    </>
  );
}
