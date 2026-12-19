import { useLocation, useNavigate, useParams } from 'react-router';
import { NotebookText } from 'lucide-react';
import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { designerEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { DesignerContactSection } from '../components/DesignerContactSection';
import { DesignerNotFound } from '../components/DesignerNotFound';
import { isCompany } from '../format';
import { parseDesignerId, useDesigner } from '../hooks/useDesigner';
import { getListBackTarget, type DesignersNavigationState } from '../navigation';
import styles from './DesignerProfilePage.module.scss';

/** Profil projektanta (`GET /api/designers/{id}`) - widok tylko do odczytu; edycja i usuwanie na osobnej stronie. */
export function DesignerProfilePage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.DESIGNER_UPDATE);

  const designerId = parseDesignerId(id);
  const listBackTo = getListBackTarget(location.state);
  const designerQuery = useDesigner(designerId);
  const notFound =
    designerId === null || (isApiError(designerQuery.error) && designerQuery.error.isNotFound);
  const designer = notFound ? undefined : designerQuery.data;

  const openEdit = () => {
    if (designer) {
      const state: DesignersNavigationState = { from: listBackTo, fromProfile: true };
      navigate(designerEditPath(designer.id), { state });
    }
  };

  let content;
  if (notFound) {
    content = <DesignerNotFound />;
  } else if (designer) {
    content = (
      <>
        <header>
          <h1 className={styles.name}>{designer.displayName}</h1>
          <p className={styles.kind}>
            {isCompany(designer) ? 'Studio projektowe' : 'Osoba fizyczna'}
          </p>
        </header>
        <DesignerContactSection designer={designer} />
        {designer.note && (
          <SectionCard title="Notatka" icon={NotebookText}>
            <p className={styles.note}>{designer.note}</p>
          </SectionCard>
        )}
      </>
    );
  } else if (designerQuery.error) {
    content = (
      <StateMessage
        variant="error"
        title={getErrorMessage(designerQuery.error)}
        description={getErrorDetail(designerQuery.error)}
        action={
          <Button variant="ghost" onClick={() => void designerQuery.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else {
    content = <StateMessage variant="loading" title="Ładowanie danych projektanta…" />;
  }

  return (
    <>
      <PageActions>
        <Button
          disabled={!canEdit || !designer}
          title={canEdit ? undefined : 'Brak uprawnień do edycji projektantów'}
          onClick={openEdit}
        >
          Edytuj projektanta
        </Button>
      </PageActions>

      <Card grow className={styles.card}>
        <BackLink to={listBackTo}>Powrót do listy projektantów</BackLink>
        {content}
      </Card>
    </>
  );
}
