import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { clientPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatPhone } from '@/utils/format';
import { getClientName } from '../format';
import type { Client } from '../types';
import { ClientStatusBadge } from './ClientStatusBadge';
import styles from './ClientsTable.module.scss';

interface ClientsTableProps {
  clients: readonly Client[];
  /** Adres bieżącej listy (z filtrami) - profil wraca do niego przyciskiem "Powrót do listy klientów". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function ClientsTable({ clients, listUrl, placeholder, isStale }: ClientsTableProps) {
  const navigate = useNavigate();
  const linkState = { from: listUrl };

  const columns: DataTableColumn<Client>[] = [
    {
      key: 'name',
      header: 'Nazwa',
      render: (client) => (
        <Link to={clientPath(client.id)} state={linkState} className={styles.nameLink}>
          {getClientName(client)}
        </Link>
      ),
    },
    { key: 'phone', header: 'Telefon', render: (client) => formatPhone(client.phoneNumber) },
    { key: 'email', header: 'E-mail', render: (client) => client.email },
    {
      key: 'status',
      header: 'Status',
      render: (client) => <ClientStatusBadge active={client.active} />,
    },
  ];

  return (
    <DataTable
      caption="Lista klientów"
      columns={columns}
      rows={clients}
      getRowKey={(client) => client.id}
      onRowActivate={(client) => navigate(clientPath(client.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
