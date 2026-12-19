import { useLocation, useNavigate, useParams } from 'react-router';
import { paths } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { AnnouncementForm } from '../components/AnnouncementForm';
import { DetailState } from '../components/DetailState';
import {
  toAnnouncementFormValues,
  toAnnouncementRequest,
  toSubmitFailure,
  type AnnouncementFormValues,
} from '../forms';
import { parseId } from '../format';
import { useAnnouncement, useUpdateAnnouncement } from '../hooks/useAnnouncements';
import { getListBackTarget } from '../navigation';
import type { Announcement } from '../types';
import styles from './DetailPage.module.scss';

/** Edycja ogłoszenia (`PUT /api/announcements/{id}`). Autor i data publikacji się nie zmieniają. */
export function AnnouncementEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state, paths.announcements);
  const announcementId = parseId(id);
  const announcementQuery = useAnnouncement(announcementId);
  const updateAnnouncement = useUpdateAnnouncement();
  const announcement = announcementQuery.data;

  const save = async (current: Announcement, values: AnnouncementFormValues) => {
    try {
      await updateAnnouncement.mutateAsync({
        id: current.id,
        request: toAnnouncementRequest(values, current.expiresAt),
      });
      showToast('Ogłoszenie zostało zapisane.');
      navigate(backTo, { replace: true });
      return undefined;
    } catch (error) {
      return toSubmitFailure<AnnouncementFormValues>(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy ogłoszeń</BackLink>
      {announcement ? (
        <>
          <h1 className={styles.title}>Edycja ogłoszenia</h1>
          <AnnouncementForm
            key={announcement.id}
            initialValues={toAnnouncementFormValues(announcement)}
            publishedAt={announcement.publishedAt}
            submitLabel="Zapisz zmiany"
            onSubmit={(values) => save(announcement, values)}
            onCancel={() => navigate(backTo)}
          />
        </>
      ) : (
        <DetailState
          isInvalidId={announcementId === null}
          error={announcementQuery.error}
          loadingTitle="Ładowanie ogłoszenia…"
          notFoundTitle="Nie znaleziono ogłoszenia"
          notFoundDescription="Ogłoszenie nie istnieje lub zostało usunięte."
          onRetry={() => void announcementQuery.refetch()}
        />
      )}
    </Card>
  );
}
