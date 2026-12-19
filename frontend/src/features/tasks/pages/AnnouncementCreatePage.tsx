import { useLocation, useNavigate } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { paths } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { AnnouncementForm } from '../components/AnnouncementForm';
import {
  EMPTY_ANNOUNCEMENT_FORM,
  toAnnouncementRequest,
  toSubmitFailure,
  type AnnouncementFormValues,
  type SubmitFailure,
} from '../forms';
import { useCreateAnnouncement } from '../hooks/useAnnouncements';
import { getListBackTarget } from '../navigation';
import styles from './DetailPage.module.scss';

/** Na tę stronę wchodzi tylko osoba z uprawnieniem, więc 403 zwykle oznacza konto bez profilu pracownika. */
function describeFailure(error: unknown): SubmitFailure<AnnouncementFormValues> {
  if (isApiError(error) && error.isForbidden) {
    return {
      formError:
        'Nie można opublikować ogłoszenia. Konto może nie mieć powiązanego profilu pracownika, który byłby autorem.',
    };
  }
  return toSubmitFailure<AnnouncementFormValues>(error);
}

/** Dodawanie ogłoszenia (`POST /api/announcements`). Autora i datę publikacji ustala serwer. */
export function AnnouncementCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state, paths.announcements);
  const createAnnouncement = useCreateAnnouncement();

  const handleSubmit = async (values: AnnouncementFormValues) => {
    try {
      await createAnnouncement.mutateAsync(toAnnouncementRequest(values));
      showToast('Ogłoszenie zostało opublikowane.');
      // Lista bez filtrów - nowe ogłoszenie jest na niej pierwsze.
      navigate(paths.announcements, { replace: true });
      return undefined;
    } catch (error) {
      return describeFailure(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy ogłoszeń</BackLink>
      <h1 className={styles.title}>Nowe ogłoszenie</h1>
      <AnnouncementForm
        initialValues={EMPTY_ANNOUNCEMENT_FORM}
        publishedAt={null}
        submitLabel="Opublikuj ogłoszenie"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </Card>
  );
}
