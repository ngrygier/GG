import { Pencil, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatDateTime } from '../dateTime';
import { getPersonName } from '../format';
import type { Announcement } from '../types';
import styles from './AnnouncementCard.module.scss';

interface AnnouncementCardProps {
  announcement: Announcement;
  /** Brak funkcji = brak uprawnienia, przycisk się nie pojawia. */
  onEdit?: () => void;
  onDelete?: () => void;
}

export function AnnouncementCard({ announcement, onEdit, onDelete }: AnnouncementCardProps) {
  const { title, content, publishedAt, expiresAt, expired, author } = announcement;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>{title}</h2>
            {expired && <StatusBadge tone="neutral" label="Wygasłe" />}
          </div>
          <p className={styles.meta}>
            <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
            {' - '}
            {author ? getPersonName(author) : 'Autor usunięty'}
          </p>
          {/* Termin wygaśnięcia jest potrzebny tylko osobie zarządzającej ogłoszeniami. */}
          {onEdit && expiresAt && (
            <p className={styles.expiry}>
              {expired ? 'Wygasło' : 'Wygasa'} {formatDateTime(expiresAt)}
            </p>
          )}
        </div>
        {(onEdit ?? onDelete) && (
          <div className={styles.actions}>
            {onEdit && (
              <IconButton label={`Edytuj ogłoszenie: ${title}`} onClick={onEdit}>
                <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
            )}
            {onDelete && (
              <IconButton label={`Usuń ogłoszenie: ${title}`} onClick={onDelete}>
                <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
            )}
          </div>
        )}
      </header>
      <p className={styles.content}>{content}</p>
    </article>
  );
}
