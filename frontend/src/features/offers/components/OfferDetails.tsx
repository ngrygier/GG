import {
  Banknote,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FilePen,
  FileText,
  Hash,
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
import { formatAmount, getContractStatusLabel, isDeadlinePassed } from '../format';
import { useOfferAuthor, useOfferClient } from '../hooks/useOfferRelations';
import type { Offer, OfferContract } from '../types';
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

function useClientName(clientId: number): string {
  const { data, isPending } = useOfferClient(clientId);
  return data?.displayName ?? (isPending ? 'Ładowanie…' : `Klient #${clientId}`);
}

interface OfferDetailsProps {
  offer: Offer;
  /** Umowa utworzona z oferty; `undefined`, gdy nieznana (brak `CONTRACT_READ` lub ładowanie). */
  contract?: OfferContract | null;
}

/** Dane oferty z `OfferResponseDTO` uzupełnione o klienta, autora i powiązaną umowę. */
export function OfferDetails({ offer, contract }: OfferDetailsProps) {
  const authorName = useAuthorName(offer.createdById);
  const clientName = useClientName(offer.clientId);
  const deadlinePassed = isDeadlinePassed(offer.status, offer.validUntil);

  return (
    <>
      <SectionCard title="Podsumowanie" icon={FileText}>
        <div className={styles.tiles}>
          <InfoTile icon={UserRound} label="Klient" value={clientName} />
          <InfoTile
            icon={Banknote}
            label="Wartość oferty"
            value={formatAmount(offer.totalAmount)}
          />
          <InfoTile icon={CalendarDays} label="Data złożenia" value={formatDate(offer.offerDate)} />
          <InfoTile
            icon={CalendarClock}
            label="Deadline"
            value={
              deadlinePassed
                ? `${formatDate(offer.validUntil)} - termin minął`
                : formatDate(offer.validUntil)
            }
          />
          <InfoTile icon={User} label="Utworzona przez" value={authorName} />
        </div>
        {deadlinePassed && (
          <p className={styles.notice}>
            Deadline minął, a oferta nadal czeka na decyzję. Status nie zmienia się automatycznie.
          </p>
        )}
      </SectionCard>

      <SectionCard title="Przedmiot oferty" icon={ClipboardList}>
        <p className={styles.description}>{offer.description ?? 'Brak opisu zamówienia.'}</p>
      </SectionCard>

      <OfferClientSection clientId={offer.clientId} />

      {contract && (
        <SectionCard title="Umowa" icon={FilePen}>
          <div className={styles.tiles}>
            <InfoTile icon={Hash} label="Numer umowy" value={contract.contractNumber} />
            <InfoTile
              icon={FileText}
              label="Status umowy"
              value={getContractStatusLabel(contract.status)}
            />
            <InfoTile
              icon={Banknote}
              label="Wartość umowy"
              value={formatAmount(contract.contractValue)}
            />
            {contract.signedDate && (
              <InfoTile
                icon={CalendarDays}
                label="Data podpisania"
                value={formatDate(contract.signedDate)}
              />
            )}
          </div>
        </SectionCard>
      )}
    </>
  );
}
