import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { designerPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatPhone } from '@/utils/formatPhone';
import { getDesignerName } from '../format';
import type { DesignersNavigationState } from '../navigation';
import type { Designer } from '../types';
import styles from './DesignersTable.module.scss';

interface DesignersTableProps {
  designers: readonly Designer[];
  /** Adres bieżącej listy (z filtrami) - profil wraca do niego przyciskiem "Powrót do listy projektantów". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function DesignersTable({ designers, listUrl, placeholder, isStale }: DesignersTableProps) {
  const navigate = useNavigate();
  const linkState: DesignersNavigationState = { from: listUrl };

  const columns: DataTableColumn<Designer>[] = [
    {
      key: 'name',
      header: 'Nazwa',
      render: (designer) => (
        <Link to={designerPath(designer.id)} state={linkState} className={styles.nameLink}>
          {getDesignerName(designer)}
        </Link>
      ),
    },
    {
      key: 'phone',
      header: 'Telefon',
      render: (designer) => formatPhone(designer.phoneNumber),
    },
    { key: 'email', header: 'E-mail', render: (designer) => designer.email },
  ];

  return (
    <DataTable
      caption="Lista projektantów"
      columns={columns}
      rows={designers}
      getRowKey={(designer) => designer.id}
      onRowActivate={(designer) => navigate(designerPath(designer.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
