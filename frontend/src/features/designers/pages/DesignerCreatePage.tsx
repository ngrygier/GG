import { useLocation, useNavigate } from 'react-router';
import { designerPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { DesignerForm } from '../components/DesignerForm';
import {
  EMPTY_DESIGNER_FORM,
  toDesignerRequest,
  toSubmitResult,
  type DesignerFormValues,
} from '../designerForm';
import { getDesignerName } from '../format';
import { useCreateDesigner } from '../hooks/useCreateDesigner';
import { getListBackTarget, type DesignersNavigationState } from '../navigation';
import styles from './DesignerFormPage.module.scss';

/** Dodawanie projektanta (`POST /api/designers`). Po zapisie - profil nowego projektanta. */
export function DesignerCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state);
  const createDesignerMutation = useCreateDesigner();

  const handleSubmit = async (values: DesignerFormValues) => {
    try {
      const designer = await createDesignerMutation.mutateAsync(toDesignerRequest(values));
      const state: DesignersNavigationState = { from: backTo };
      showToast(`Dodano projektanta: ${getDesignerName(designer)}.`);
      // replace: przycisk "wstecz" z profilu wraca do listy, a nie do wypełnionego formularza.
      navigate(designerPath(designer.id), { replace: true, state });
      return undefined;
    } catch (error) {
      return toSubmitResult(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy projektantów</BackLink>
      <h1 className={styles.title}>Nowy projektant</h1>
      <DesignerForm
        initialValues={EMPTY_DESIGNER_FORM}
        submitLabel="Zapisz projektanta"
        submittingLabel="Zapisywanie…"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
