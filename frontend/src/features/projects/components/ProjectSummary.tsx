import { useState, type ReactNode } from 'react';
import {
  Banknote,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  Copy,
  FilePen,
  FileText,
  Hash,
  Mail,
  MapPin,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router';
import { clientPath, contractPath, offerPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { InfoTile } from '@/components/ui/InfoTile';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { EMPTY_VALUE, formatDate, formatPhone } from '@/utils/format';
import {
  formatAmount,
  formatCityLine,
  formatStreetLine,
  getContractStatusLabel,
  getOfferStatusLabel,
  getStatusLabel,
} from '../format';
import {
  useProjectClient,
  useProjectContract,
  useProjectOffer,
} from '../hooks/useProjectRelations';
import type { Project } from '../types';
import { Notice } from './Notice';
import styles from './ProjectSummary.module.scss';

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

function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.link}>
      {children}
    </Link>
  );
}

function BasicInfoSection({ project }: { project: Project }) {
  return (
    <SectionCard title="Informacje podstawowe" icon={ClipboardList}>
      <div className={styles.tiles}>
        <InfoTile icon={ClipboardList} label="Zamówienie" value={project.projectName} />
        <InfoTile icon={FileText} label="Status" value={getStatusLabel(project.status)} />
        <InfoTile
          icon={CalendarDays}
          label="Data rozpoczęcia"
          value={project.startDate ? formatDate(project.startDate) : 'Nie ustalono'}
        />
        <InfoTile
          icon={CalendarCheck}
          label="Termin realizacji"
          value={project.endDate ? formatDate(project.endDate) : 'Nie ustalono'}
        />
      </div>
      <div className={styles.description}>
        <span className={styles.descriptionLabel}>Opis</span>
        {project.description ? (
          <p className={styles.descriptionText}>{project.description}</p>
        ) : (
          <p className={styles.muted}>Brak opisu.</p>
        )}
      </div>
    </SectionCard>
  );
}

function AddressSection({ project }: { project: Project }) {
  const [copied, setCopied] = useState(false);
  const street = formatStreetLine(project);
  const city = formatCityLine(project);
  const canCopy = typeof navigator !== 'undefined' && navigator.clipboard !== undefined;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${street}, ${city}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <SectionCard title="Adres realizacji" icon={MapPin}>
      <div className={styles.address}>
        <MapPin className={styles.addressIcon} size={20} strokeWidth={1.75} aria-hidden="true" />
        <address className={styles.addressText}>
          <span className={styles.addressStreet}>{street}</span>
          <span>{city}</span>
        </address>
        {canCopy && (
          <Button variant="ghost" icon={<Copy size={14} />} onClick={() => void copy()}>
            {copied ? 'Skopiowano' : 'Kopiuj adres'}
          </Button>
        )}
      </div>
      <dl className={styles.addressParts}>
        <div>
          <dt>Ulica</dt>
          <dd>{project.installationStreet}</dd>
        </div>
        <div>
          <dt>Nr budynku</dt>
          <dd>{project.installationBuildingNumber}</dd>
        </div>
        <div>
          <dt>Nr lokalu</dt>
          <dd>{project.installationApartmentNumber ?? EMPTY_VALUE}</dd>
        </div>
        <div>
          <dt>Kod pocztowy</dt>
          <dd>{project.installationPostalCode}</dd>
        </div>
        <div>
          <dt>Miasto</dt>
          <dd>{project.installationCity}</dd>
        </div>
      </dl>
    </SectionCard>
  );
}

function ClientSection({ clientId, canRead }: { clientId: number; canRead: boolean }) {
  const clientQuery = useProjectClient(clientId, canRead);
  const client = clientQuery.data;

  let content;
  if (!canRead) {
    content = <Notice>Klient #{clientId}. Nie masz uprawnień do podglądu danych klientów.</Notice>;
  } else if (client) {
    content = (
      <>
        <div className={styles.stack}>
          <InfoTile icon={UserRound} label="Nazwa" value={client.displayName} />
          <InfoTile icon={Phone} label="Numer telefonu" value={formatPhone(client.phoneNumber)} />
          <InfoTile icon={Mail} label="Adres e-mail" value={client.email} />
        </div>
        <SectionLink to={clientPath(client.id)}>Przejdź do profilu klienta</SectionLink>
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

function OfferSection({ offerId, canRead }: { offerId: number | null; canRead: boolean }) {
  const offerQuery = useProjectOffer(offerId, canRead);
  const offer = offerQuery.data;

  let content;
  if (offerId === null) {
    content = <Notice>Projekt nie ma powiązanej oferty.</Notice>;
  } else if (!canRead) {
    content = <Notice>Oferta #{offerId}. Nie masz uprawnień do podglądu ofert.</Notice>;
  } else if (offer) {
    content = (
      <>
        <div className={styles.stack}>
          <InfoTile icon={Hash} label="Numer oferty" value={offer.offerNumber} />
          <InfoTile icon={FileText} label="Status" value={getOfferStatusLabel(offer.status)} />
          <InfoTile icon={Banknote} label="Wartość" value={formatAmount(offer.totalAmount)} />
        </div>
        <SectionLink to={offerPath(offer.id)}>Przejdź do oferty</SectionLink>
      </>
    );
  } else {
    content = <RelatedState query={offerQuery} subject="oferty" />;
  }

  return (
    <SectionCard title="Powiązana oferta" icon={FileText}>
      {content}
    </SectionCard>
  );
}

function ContractSection({ projectId, canRead }: { projectId: number; canRead: boolean }) {
  const contractQuery = useProjectContract(projectId, canRead);
  const contract = contractQuery.data;

  let content;
  if (!canRead) {
    content = <Notice>Nie masz uprawnień do podglądu umów.</Notice>;
  } else if (contract === null) {
    content = <Notice>Żadna umowa nie jest powiązana z tym projektem.</Notice>;
  } else if (contract) {
    content = (
      <>
        <div className={styles.stack}>
          <InfoTile icon={Hash} label="Numer umowy" value={contract.contractNumber} />
          <InfoTile
            icon={FileText}
            label="Status"
            value={getContractStatusLabel(contract.status)}
          />
          <InfoTile
            icon={Banknote}
            label="Wartość umowy"
            value={formatAmount(contract.contractValue)}
          />
          <InfoTile
            icon={CalendarCheck}
            label="Data podpisania"
            value={contract.signedDate ? formatDate(contract.signedDate) : 'Nie podpisano'}
          />
        </div>
        <SectionLink to={contractPath(contract.id)}>Przejdź do umowy</SectionLink>
      </>
    );
  } else {
    content = <RelatedState query={contractQuery} subject="umowy" />;
  }

  return (
    <SectionCard title="Powiązana umowa" icon={FilePen}>
      {content}
    </SectionCard>
  );
}

/**
 * Zakładka "Podsumowanie": dane projektu z `ProjectResponseDTO` oraz klient, oferta i umowa pobierane
 * osobno - każde tylko z uprawnieniem do odczytu swojego modułu.
 */
export function ProjectSummary({ project }: { project: Project }) {
  const { session } = useAuth();
  const canReadClients = hasPermission(session, Permissions.CLIENT_READ);
  const canReadOffers = hasPermission(session, Permissions.OFFER_READ);
  const canReadContracts = hasPermission(session, Permissions.CONTRACT_READ);

  return (
    <div className={styles.layout}>
      <div className={styles.column}>
        <BasicInfoSection project={project} />
        <AddressSection project={project} />
      </div>
      <div className={styles.column}>
        <ClientSection clientId={project.clientId} canRead={canReadClients} />
        <ContractSection projectId={project.id} canRead={canReadContracts} />
        <OfferSection offerId={project.offerId} canRead={canReadOffers} />
      </div>
    </div>
  );
}
