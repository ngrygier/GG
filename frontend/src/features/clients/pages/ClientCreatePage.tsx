import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { clientPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import {
  createEmptyClientForm,
  toCreateRequest,
  toSubmitResult,
  type ClientFormValues,
} from '../clientForm';
import { ClientForm } from '../components/ClientForm';
import { useCreateClient } from '../hooks/useCreateClient';
import { getListBackTarget, type ClientsNavigationState } from '../navigation';
import styles from './ClientFormPage.module.scss';

/** Dodawanie klienta (`POST /api/clients`). Po zapisie - profil nowego klienta. */
export function ClientCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = getListBackTarget(location.state);
  const createClientMutation = useCreateClient();
  const [initialValues] = useState(createEmptyClientForm);

  const handleSubmit = async (values: ClientFormValues) => {
    try {
      const client = await createClientMutation.mutateAsync(toCreateRequest(values));
      const state: ClientsNavigationState = { from: backTo };
      // replace: przycisk "wstecz" z profilu wraca do listy, a nie do wypełnionego formularza.
      navigate(clientPath(client.id), { replace: true, state });
      return undefined;
    } catch (error) {
      return toSubmitResult(error, values.kind);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy klientów</BackLink>
      <h1 className={styles.title}>Nowy klient</h1>
      <ClientForm
        initialValues={initialValues}
        submitLabel="Zapisz klienta"
        submittingLabel="Zapisywanie…"
        withAddresses
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
