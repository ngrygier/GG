import {
  Banknote,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileText,
  Mail,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router';
import { clientPath } from '@/app/paths';
import { Button } from '@/components/ui/Button';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { formatDate, formatPhone } from '@/utils/format';
import { formatAmount } from '../format';
import { useOfferAuthor, useOfferClient } from '../hooks/useOfferRelations';
import type { Offer } from '../types';
import styles from './OfferDetails.module.scss';

function useAuthorName(createdById: number | null): string {
  const { data, isPending } = useOfferAuthor(createdById);
  if (createdById === null) {
    return 'Pracownik usunięty';
  }
  if (data) {
    return `${data.firstName} ${data.lastName}`.trim();
  }
  return isPending ? 'Ładowanie…' : `Pracownik #${createdById}`;
}

function OfferClientSection({ clientId }: { clientId: number }) {
  const clientQuery = useOfferClient(clientId);
  const client = clientQuery.data;

  let content;
  if (client) {
    content = (
      <>
        <div className={styles.tiles}>
          <InfoTile icon={UserRound} label="Nazwa" value={client.displayName} />
          <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(client.phoneNumber)} />
          <InfoTile icon={Mail} label="Adres e-mail" value={client.email} />
        </div>
        <Link to={clientPath(client.id)} className={styles.link}>
          Przejdź do profilu klienta
        </Link>
      </>
    );
  } else if (clientQuery.error) {
    content = (
      <StateMessage
        variant="error"
        title="Nie udało się pobrać danych klienta."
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
    <SectionCard title="Klient" icon={User}>
      {content}
    </SectionCard>
  );
}

/** Dane oferty z `OfferResponseDTO` uzupełnione o klienta i autora pobranych po id. */
export function OfferDetails({ offer }: { offer: Offer }) {
  const authorName = useAuthorName(offer.createdById);

  return (
    <>
      <SectionCard title="Informacje o ofercie" icon={FileText}>
        <div className={styles.tiles}>
          <InfoTile
            icon={Banknote}
            label="Wartość oferty"
            value={formatAmount(offer.totalAmount)}
          />
          <InfoTile icon={UserRound} label="Utworzona przez" value={authorName} />
          <InfoTile icon={CalendarDays} label="Data złożenia" value={formatDate(offer.offerDate)} />
          <InfoTile
            icon={CalendarClock}
            label="Deadline (oferta ważna do)"
            value={formatDate(offer.validUntil)}
          />
        </div>
      </SectionCard>
      <OfferClientSection clientId={offer.clientId} />
      <SectionCard title="Opis zamówienia" icon={ClipboardList}>
        <p className={styles.description}>{offer.description ?? 'Brak opisu.'}</p>
      </SectionCard>
    </>
  );
}
