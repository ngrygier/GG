import type { ReactNode } from 'react';
import {
  Banknote,
  CalendarCheck,
  CalendarDays,
  FilePen,
  FileText,
  FolderOpen,
  Hash,
  Info,
  Mail,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router';
import { clientPath, offerPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { EMPTY_VALUE, formatDate, formatPhone } from '@/utils/format';
import {
  formatAmount,
  getOfferStatusLabel,
  getProjectStatusLabel,
  getStatusLabel,
} from '../format';
import {
  useContractClient,
  useContractOffer,
  useContractProject,
} from '../hooks/useContractRelations';
import type { Contract } from '../types';
import { ContractWorkflow } from './ContractWorkflow';
import styles from './ContractDetails.module.scss';

interface RelatedQuery {
  error: unknown;
  refetch: () => unknown;
}

/** Wspólny stan sekcji powiązanych danych: błąd z ponowieniem albo ładowanie. */
function RelatedState({ query, subject }: { query: RelatedQuery; subject: string }) {
  if (query.error) {
    return (
      <StateMessage
        variant="error"
        title={`Nie udało się pobrać danych ${subject}.`}
        action={
          <Button variant="ghost" onClick={() => void query.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  }
  return <StateMessage variant="loading" title={`Ładowanie danych ${subject}…`} />;
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className={styles.notice}>
      <Info size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function ClientSection({ clientId, canRead }: { clientId: number; canRead: boolean }) {
  const clientQuery = useContractClient(clientId, canRead);
  const client = clientQuery.data;

  let content;
  if (!canRead) {
    content = <Notice>Nie masz uprawnień do podglądu danych klientów.</Notice>;
  } else if (client) {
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
  } else {
    content = <RelatedState query={clientQuery} subject="klienta" />;
  }

  return (
    <SectionCard title="Klient" icon={User}>
      {content}
    </SectionCard>
  );
}

interface OfferSectionProps {
  offerId: number | null;
  canRead: boolean;
  offerQuery: ReturnType<typeof useContractOffer>;
}

function OfferSection({ offerId, canRead, offerQuery }: OfferSectionProps) {
  const offer = offerQuery.data;

  let content;
  if (offerId === null) {
    content = <Notice>Umowa nie została utworzona z oferty.</Notice>;
  } else if (!canRead) {
    content = <Notice>Nie masz uprawnień do podglądu ofert (oferta #{offerId}).</Notice>;
  } else if (offer) {
    content = (
      <>
        <div className={styles.tiles}>
          <InfoTile icon={Hash} label="Numer oferty" value={offer.offerNumber} />
          <InfoTile
            icon={FileText}
            label="Status oferty"
            value={getOfferStatusLabel(offer.status)}
          />
          <InfoTile
            icon={Banknote}
            label="Wartość oferty"
            value={formatAmount(offer.totalAmount)}
          />
          <InfoTile icon={CalendarDays} label="Data złożenia" value={formatDate(offer.offerDate)} />
        </div>
        <Link to={offerPath(offer.id)} className={styles.link}>
          Przejdź do oferty
        </Link>
      </>
    );
  } else {
    content = <RelatedState query={offerQuery} subject="oferty" />;
  }

  return (
    <SectionCard title="Oferta źródłowa" icon={FileText}>
      {content}
    </SectionCard>
  );
}

function ProjectSection({ contract, canRead }: { contract: Contract; canRead: boolean }) {
  const projectQuery = useContractProject(contract.projectId, canRead);
  const project = projectQuery.data;

  let content;
  if (contract.projectId === null) {
    // Backend nie ma operacji tworzenia projektu (`POST /api/projects`) - bez akcji przejścia do realizacji.
    content =
      contract.status === 'SIGNED' ? (
        <Notice>
          Umowa jest podpisana, więc kolejnym etapem jest realizacja zamówienia w projekcie.
          Utworzenie projektu nie jest obecnie możliwe, ponieważ system nie udostępnia jeszcze tej
          operacji.
        </Notice>
      ) : (
        <Notice>Realizacja zamówienia (projekt) rozpoczyna się po podpisaniu umowy.</Notice>
      );
  } else if (!canRead) {
    content = (
      <Notice>
        Umowa jest powiązana z projektem #{contract.projectId}. Nie masz uprawnień do podglądu
        projektów.
      </Notice>
    );
  } else if (project) {
    content = (
      <div className={styles.tiles}>
        <InfoTile icon={FolderOpen} label="Nazwa projektu" value={project.projectName} />
        <InfoTile
          icon={FileText}
          label="Status projektu"
          value={getProjectStatusLabel(project.status)}
        />
        <InfoTile
          icon={CalendarDays}
          label="Data rozpoczęcia"
          value={project.startDate ? formatDate(project.startDate) : EMPTY_VALUE}
        />
        <InfoTile
          icon={CalendarCheck}
          label="Termin zakończenia"
          value={project.endDate ? formatDate(project.endDate) : EMPTY_VALUE}
        />
      </div>
    );
  } else {
    content = <RelatedState query={projectQuery} subject="projektu" />;
  }

  return (
    <SectionCard title="Realizacja" icon={FolderOpen}>
      {content}
    </SectionCard>
  );
}

/**
 * Umowa z `ContractResponseDTO` uzupełniona o klienta, ofertę źródłową i projekt. Każde powiązanie jest
 * pobierane tylko z uprawnieniem do odczytu jego modułu.
 */
export function ContractDetails({ contract }: { contract: Contract }) {
  const { session } = useAuth();
  const canReadClients = hasPermission(session, Permissions.CLIENT_READ);
  const canReadOffers = hasPermission(session, Permissions.OFFER_READ);
  const canReadProjects = hasPermission(session, Permissions.PROJECT_READ);
  const offerQuery = useContractOffer(contract.offerId, canReadOffers);
  const clientQuery = useContractClient(contract.clientId, canReadClients);

  let clientName = `Klient #${contract.clientId}`;
  if (clientQuery.data) {
    clientName = clientQuery.data.displayName;
  } else if (canReadClients && clientQuery.isPending) {
    clientName = 'Ładowanie…';
  }

  return (
    <>
      <ContractWorkflow contract={contract} offerNumber={offerQuery.data?.offerNumber} />

      <SectionCard title="Podsumowanie" icon={FilePen}>
        <div className={styles.tiles}>
          <InfoTile icon={UserRound} label="Klient" value={clientName} />
          <InfoTile
            icon={Banknote}
            label="Wartość umowy"
            value={formatAmount(contract.contractValue)}
          />
          <InfoTile icon={FileText} label="Status" value={getStatusLabel(contract.status)} />
          <InfoTile
            icon={CalendarCheck}
            label="Data podpisania"
            value={contract.signedDate ? formatDate(contract.signedDate) : 'Nie podpisano'}
          />
        </div>
      </SectionCard>

      <OfferSection offerId={contract.offerId} canRead={canReadOffers} offerQuery={offerQuery} />
      <ClientSection clientId={contract.clientId} canRead={canReadClients} />
      <ProjectSection contract={contract} canRead={canReadProjects} />
    </>
  );
}
