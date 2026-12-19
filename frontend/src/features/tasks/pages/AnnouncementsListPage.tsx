import { useCallback, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { announcementEditPath, paths } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/useToast';
import { useSearchText } from '@/hooks/useSearchText';
import { cx } from '@/utils/cx';
import { PAGE_SIZE } from '../api';
import { AnnouncementCard } from '../components/AnnouncementCard';
import { AnnouncementFiltersPanel } from '../components/AnnouncementFiltersPanel';
import { DeleteDialog } from '../components/DeleteDialog';
import { ListState } from '../components/ListState';
import { ListToolbar } from '../components/ListToolbar';
import { ModuleHeader } from '../components/ModuleHeader';
import {
  countFilters,
  parseAnnouncementFilters,
  parseManagedAnnouncementFilters,
} from '../filters';
import { useAnnouncements, useDeleteAnnouncement } from '../hooks/useAnnouncements';
import { useExistingPage } from '../hooks/useExistingPage';
import { useListParams } from '../hooks/useListParams';
import type { ListNavigationState } from '../navigation';
import type { Announcement } from '../types';
import styles from './ListPage.module.scss';

const LIST_TEXTS = {
  loading: 'Ładowanie ogłoszeń…',
  empty: 'Brak ogłoszeń',
  emptyDescription: 'Nie ma aktualnych ogłoszeń.',
  noResults: 'Żadne ogłoszenie nie pasuje do wyszukiwania lub wybranych filtrów.',
};

/** Zakładka "Ogłoszenia": czytają wszyscy, zarządza właściciel. Najnowsze pierwsze. */
export function AnnouncementsListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const showToast = useToast();
  const canCreate = hasPermission(session, Permissions.ANNOUNCEMENT_CREATE);
  const canUpdate = hasPermission(session, Permissions.ANNOUNCEMENT_UPDATE);
  const canDelete = hasPermission(session, Permissions.ANNOUNCEMENT_DELETE);
  const navigationState: ListNavigationState = { from: location.pathname + location.search };

  const { filters, page, setFilters, setPage } = useListParams(
    canUpdate ? parseManagedAnnouncementFilters : parseAnnouncementFilters,
  );
  const { q, ...panelFilters } = filters;

  const commitQuery = useCallback(
    (query: string | undefined) => setFilters({ ...filters, q: query }, { replace: true }),
    [filters, setFilters],
  );
  const [searchText, setSearchText] = useSearchText(q, commitQuery);

  const announcementsQuery = useAnnouncements(filters, page);
  const announcements = announcementsQuery.data?.content ?? [];
  const isPageMissing = useExistingPage(
    announcementsQuery.data,
    announcementsQuery.isPlaceholderData,
    page,
    setPage,
  );
  const deleteAnnouncement = useDeleteAnnouncement();
  const [toDelete, setToDelete] = useState<Announcement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const changePage = (next: number) => {
    setPage(next);
    titleRef.current?.scrollIntoView({ block: 'center' });
  };

  const openEdit = (id: number) => navigate(announcementEditPath(id), { state: navigationState });

  const showCards = !announcementsQuery.error && announcements.length > 0;
  const isStale = announcementsQuery.isPlaceholderData;

  return (
    <>
      <ModuleHeader
        action={
          <Button
            icon={<Plus size={14} strokeWidth={2.25} />}
            disabled={!canCreate}
            title={canCreate ? undefined : 'Brak uprawnień do dodawania ogłoszeń'}
            onClick={() => navigate(paths.announcementNew, { state: navigationState })}
          >
            Dodaj ogłoszenie
          </Button>
        }
      />

      <Card grow>
        <h1 ref={titleRef} className={styles.title}>
          Lista ogłoszeń
        </h1>

        <ListToolbar
          searchLabel="Szukaj ogłoszenia"
          searchText={searchText}
          onSearchChange={setSearchText}
          filtersLabel="Filtry listy ogłoszeń"
          activeFilters={countFilters(panelFilters)}
          renderFilters={(close) => (
            <AnnouncementFiltersPanel
              value={panelFilters}
              withAuthor={hasPermission(session, Permissions.EMPLOYEE_READ)}
              withExpired={canUpdate}
              onApply={(next) => {
                setFilters({ ...next, q });
                close();
              }}
            />
          )}
        />

        <div className={styles.listArea}>
          {showCards ? (
            <ul className={cx(styles.announcements, isStale && styles.stale)} aria-busy={isStale}>
              {announcements.map((announcement) => (
                <li key={announcement.id}>
                  <AnnouncementCard
                    announcement={announcement}
                    onEdit={canUpdate ? () => openEdit(announcement.id) : undefined}
                    onDelete={canDelete ? () => setToDelete(announcement) : undefined}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <ListState
              texts={LIST_TEXTS}
              isPending={announcementsQuery.isPending || isPageMissing}
              error={announcementsQuery.error}
              hasFilters={countFilters(filters) > 0}
              onRetry={() => void announcementsQuery.refetch()}
              onClearFilters={() => setFilters({})}
            />
          )}
        </div>

        {showCards && announcementsQuery.data && (
          <Pagination
            itemsLabel="Ogłoszenia"
            page={page}
            size={PAGE_SIZE}
            totalPages={announcementsQuery.data.totalPages}
            totalElements={announcementsQuery.data.totalElements}
            onPageChange={changePage}
          />
        )}
      </Card>

      {toDelete && (
        <DeleteDialog
          title="Usunąć ogłoszenie?"
          confirmLabel="Usuń ogłoszenie"
          goneMessage="To ogłoszenie zostało już usunięte."
          onDelete={() => deleteAnnouncement.mutateAsync(toDelete.id)}
          onDeleted={(gone) => {
            setToDelete(null);
            if (gone) {
              void announcementsQuery.refetch();
            } else {
              showToast('Ogłoszenie zostało usunięte.');
            }
          }}
          onClose={() => setToDelete(null)}
        >
          <p>
            Ogłoszenie <strong>{toDelete.title}</strong> zostanie trwale usunięte. Tej operacji nie
            można cofnąć.
          </p>
        </DeleteDialog>
      )}
    </>
  );
}
