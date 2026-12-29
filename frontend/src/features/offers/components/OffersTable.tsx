import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { offerPath } from '@/app/paths';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EMPTY_VALUE, formatDate } from '@/utils/format';
import { isDeadlinePassed } from '../format';
import { useOfferClient } from '../hooks/useOfferRelations';
import type { OffersNavigationState } from '../navigation';
import type { Offer } from '../types';
import { OfferStatusBadge } from './OfferStatusBadge';
import styles from './OffersTable.module.scss';

/** Nazwa klienta pobierana osobno (z cache) - lista ofert zwraca tylko `clientId`. */
function ClientName({ clientId }: { clientId: number }) {
  const { data, isPending } = useOfferClient(clientId);
  return data?.displayName ?? (isPending ? 'Ładowanie…' : `Klient #${clientId}`);
}

interface OffersTableProps {
  offers: readonly Offer[];
  /** Adres bieżącej listy (z filtrami) - szczegóły wracają do niego przyciskiem "Powrót do listy ofert". */
  listUrl: string;
  placeholder?: ReactNode;
  isStale?: boolean;
}

export function OffersTable({ offers, listUrl, placeholder, isStale }: OffersTableProps) {
  const navigate = useNavigate();
  const linkState: OffersNavigationState = { from: listUrl };

  const columns: DataTableColumn<Offer>[] = [
    {
      key: 'client',
      header: 'Klient',
      render: (offer) => (
        <Link
          to={offerPath(offer.id)}
          state={linkState}
          className={styles.link}
          title={`Oferta ${offer.offerNumber}`}
        >
          <ClientName clientId={offer.clientId} />
        </Link>
      ),
    },
    {
      key: 'description',
      header: 'Zamówienie',
      render: (offer) => (
        <span className={styles.description} title={offer.description ?? undefined}>
          {offer.description ?? EMPTY_VALUE}
        </span>
      ),
    },
    { key: 'offerDate', header: 'Data złożenia', render: (offer) => formatDate(offer.offerDate) },
    {
      key: 'validUntil',
      header: 'Deadline',
      render: (offer) =>
        isDeadlinePassed(offer.status, offer.validUntil) ? (
          <span className={styles.overdue} title="Termin minął - oferta nadal czeka na decyzję">
            {formatDate(offer.validUntil)}
            <span className={styles.srOnly}> (termin minął)</span>
          </span>
        ) : (
          formatDate(offer.validUntil)
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (offer) => <OfferStatusBadge status={offer.status} />,
    },
  ];

  return (
    <DataTable
      caption="Lista ofert"
      columns={columns}
      rows={offers}
      getRowKey={(offer) => offer.id}
      onRowActivate={(offer) => navigate(offerPath(offer.id), { state: linkState })}
      placeholder={placeholder}
      isStale={isStale}
    />
  );
}
