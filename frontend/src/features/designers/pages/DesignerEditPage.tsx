import { useLocation, useNavigate, useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { getErrorDetail, getErrorMessage } from '@/api/errorMessages';
import { designerPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/useToast';
import { DeleteDesignerSection } from '../components/DeleteDesignerSection';
import { DesignerForm } from '../components/DesignerForm';
import { DesignerNotFound } from '../components/DesignerNotFound';
import {
  toDesignerRequest,
  toFormValues,
  toSubmitResult,
  type DesignerFormValues,
} from '../designerForm';
import { getDesignerName } from '../format';
import { parseDesignerId, useDesigner } from '../hooks/useDesigner';
import { useUpdateDesigner } from '../hooks/useUpdateDesigner';
import { getListBackTarget, isFromProfile, type DesignersNavigationState } from '../navigation';
import styles from './DesignerFormPage.module.scss';

/** Edycja danych projektanta (`PUT /api/designers/{id}`) i usuwanie (`DELETE`). */
export function DesignerEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { session } = useAuth();
  const canDelete = hasPermission(session, Permissions.DESIGNER_DELETE);

  const designerId = parseDesignerId(id);
  const listBackTo = getListBackTarget(location.state);
  const profileState: DesignersNavigationState = { from: listBackTo };

  // PUT zastępuje wszystkie pola, więc formularz czeka na bieżące dane zamiast startować z cache.
  const designerQuery = useDesigner(designerId, { alwaysRefetch: true });
  const updateDesignerMutation = useUpdateDesigner();
  const designer = designerQuery.isFetchedAfterMount ? designerQuery.data : undefined;

  /** Powrót do profilu: krok wstecz, jeśli edycję otwarto z profilu (bez dublowania wpisów w historii). */
  const returnToProfile = (targetId: number) => {
    if (isFromProfile(location.state)) {
      navigate(-1);
    } else {
      navigate(designerPath(targetId), { replace: true, state: profileState });
    }
  };

  const handleSubmit = async (targetId: number, values: DesignerFormValues) => {
    try {
      const updated = await updateDesignerMutation.mutateAsync({
        id: targetId,
        request: toDesignerRequest(values),
      });
      showToast(`Zapisano zmiany: ${getDesignerName(updated)}.`);
      returnToProfile(targetId);
      return undefined;
    } catch (error) {
      return toSubmitResult(error);
    }
  };

  let content;
  if (designerId === null || (isApiError(designerQuery.error) && designerQuery.error.isNotFound)) {
    content = <DesignerNotFound />;
  } else if (designer) {
    content = (
      <>
        <header className={styles.header}>
          <h1 className={styles.title}>Edycja projektanta</h1>
          <p className={styles.meta}>{getDesignerName(designer)}</p>
        </header>
        <DesignerForm
          key={designer.id}
          initialValues={toFormValues(designer)}
          submitLabel="Zapisz zmiany"
          submittingLabel="Zapisywanie…"
          onSubmit={(values) => handleSubmit(designer.id, values)}
          onCancel={() => returnToProfile(designer.id)}
        />
        {canDelete && (
          <DeleteDesignerSection
            designerId={designer.id}
            designerName={getDesignerName(designer)}
            onDeleted={() => navigate(listBackTo, { replace: true })}
          />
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
    <Card grow className={styles.card}>
      {designerId !== null && (
        <BackLink to={designerPath(designerId)} state={profileState}>
          Powrót do profilu projektanta
        </BackLink>
      )}
      {content}
    </Card>
  );
}
