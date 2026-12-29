import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { contractPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EMPTY_VALUE, formatDate } from '@/utils/format';
import { formatAmount } from '../format';
import { useContractClient } from '../hooks/useContractRelations';
import type { ContractsNavigationState } from '../navigation';
import type { Contract } from '../types';
import { ContractStatusBadge } from './ContractStatusBadge';
import styles from './ContractsTable.module.scss';

/** Nazwa klienta pobierana osobno (z cache) - lista umów zwraca tylko `clientId`. Wymaga `CLIENT_READ`. */
function ClientName({ clientId, canRead }: { clientId: number; canRead: boolean }) {
  const { data, isPending } = useContractClient(clientId, canRead);
  if (!canRead) {
    return `Klient #${clientId}`;
  }
  return data?.displayName ?? (isPending ? 'Ładowanie…' : `Klient #${clientId}`);
}

interface ContractsTableProps {
  contracts: readonly Contract[];
  /** Adres bieżącej listy (strona, kolejność) - szczegóły wracają do niego przyciskiem "Powrót do listy umów". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function ContractsTable({ contracts, listUrl, placeholder, isStale }: ContractsTableProps) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const canReadClients = hasPermission(session, Permissions.CLIENT_READ);
  const linkState: ContractsNavigationState = { from: listUrl };

  const columns: DataTableColumn<Contract>[] = [
    {
      key: 'contractNumber',
      header: 'Numer umowy',
      render: (contract) => (
        <Link to={contractPath(contract.id)} state={linkState} className={styles.link}>
          {contract.contractNumber}
        </Link>
      ),
    },
    {
      key: 'client',
      header: 'Klient',
      render: (contract) => <ClientName clientId={contract.clientId} canRead={canReadClients} />,
    },
    {
      key: 'contractValue',
      header: 'Wartość',
      render: (contract) => formatAmount(contract.contractValue),
    },
    {
      key: 'signedDate',
      header: 'Data podpisania',
      render: (contract) => (contract.signedDate ? formatDate(contract.signedDate) : EMPTY_VALUE),
    },
    {
      key: 'status',
      header: 'Status',
      render: (contract) => <ContractStatusBadge status={contract.status} />,
    },
  ];

  return (
    <DataTable
      caption="Lista umów"
      columns={columns}
      rows={contracts}
      getRowKey={(contract) => contract.id}
      onRowActivate={(contract) => navigate(contractPath(contract.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
