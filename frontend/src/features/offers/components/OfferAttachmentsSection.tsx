import { useState } from 'react';
import { Download, Eye, FileImage, FileText, Paperclip, Trash2 } from 'lucide-react';
import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconButton } from '@/components/ui/IconButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { StateMessage } from '@/components/ui/StateMessage';
import { useToast } from '@/components/ui/useToast';
import { fetchOfferAttachmentFile } from '../api';
import {
  canPreview,
  getFileTypeLabel,
  openPreview,
  pluralizeFiles,
  saveBlob,
  type UploadIssue,
} from '../attachmentFiles';
import { formatDateTime, formatFileSize } from '../format';
import {
  useDeleteOfferAttachment,
  useOfferAttachments,
  useUploadOfferAttachments,
} from '../hooks/useOfferAttachments';
import type { OfferAttachment } from '../types';
import { AttachmentPicker } from './AttachmentPicker';
import styles from './Attachments.module.scss';
import { UploadIssuesAlert } from './UploadIssuesAlert';

interface OfferAttachmentsSectionProps {
  offerId: number;
  /**
   * Formularz edycji: dodawanie i usuwanie plików (zapisywane od razu). Bez tego - szczegóły oferty, tylko
   * lista, podgląd i pobieranie.
   */
  editable?: boolean;
  /** Pliki, których nie udało się dodać przy tworzeniu oferty - pokazywane po przejściu do edycji. */
  initialIssues?: readonly UploadIssue[];
}

/**
 * Załączniki oferty: lista z `GET /api/offers/{id}/attachments`, podgląd i pobieranie treści, a w edycji także
 * dodawanie (wspólne `uploadAttachmentFiles`) i usuwanie z potwierdzeniem.
 */
export function OfferAttachmentsSection({
  offerId,
  editable = false,
  initialIssues = [],
}: OfferAttachmentsSectionProps) {
  const showToast = useToast();
  const attachmentsQuery = useOfferAttachments(offerId);
  const upload = useUploadOfferAttachments();
  const remove = useDeleteOfferAttachment(offerId);
  const [uploadIssues, setUploadIssues] = useState<readonly UploadIssue[]>(initialIssues);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loadingFileId, setLoadingFileId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<OfferAttachment | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const attachments = attachmentsQuery.data ?? [];

  const handleFiles = async (files: File[]) => {
    setUploadIssues([]);
    setFileError(null);
    try {
      const { added, issues } = await upload.mutateAsync({ offerId, files });
      setUploadIssues(issues);
      if (added > 0) {
        showToast(added === 1 ? 'Dodano plik.' : `Dodano ${added} ${pluralizeFiles(added)}.`);
      }
    } catch (error) {
      setFileError(getErrorMessage(error));
    }
  };

  const withFile = async (
    attachment: OfferAttachment,
    action: (load: () => Promise<Blob>) => Promise<void>,
  ) => {
    setFileError(null);
    setLoadingFileId(attachment.id);
    try {
      await action(() => fetchOfferAttachmentFile(offerId, attachment.id));
    } catch (error) {
      setFileError(
        isApiError(error) && error.isNotFound
          ? `Plik „${attachment.fileName}” został już usunięty.`
          : `Nie udało się pobrać pliku „${attachment.fileName}”. ${getErrorMessage(error)}`,
      );
      if (isApiError(error) && error.isNotFound) {
        void attachmentsQuery.refetch();
      }
    } finally {
      setLoadingFileId(null);
    }
  };

  const download = (attachment: OfferAttachment) =>
    withFile(attachment, async (load) => saveBlob(await load(), attachment.fileName));

  const preview = (attachment: OfferAttachment) =>
    withFile(attachment, async (load) => {
      if (!(await openPreview(load, attachment.contentType))) {
        setFileError(
          'Przeglądarka zablokowała okno podglądu. Zezwól na wyskakujące okna dla CRM albo pobierz plik.',
        );
      }
    });

  const closeDelete = () => {
    setToDelete(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!toDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await remove.mutateAsync(toDelete.id);
      showToast('Plik został usunięty.');
      closeDelete();
    } catch (error) {
      if (isApiError(error) && error.isNotFound) {
        // Ktoś usunął plik wcześniej - lista już się odświeża.
        closeDelete();
        return;
      }
      setDeleteError(getErrorMessage(error));
    }
  };

  let content;
  if (attachmentsQuery.isPending) {
    content = <StateMessage variant="loading" title="Ładowanie załączników…" />;
  } else if (attachmentsQuery.error) {
    content = (
      <StateMessage
        variant="error"
        title="Nie udało się pobrać listy załączników."
        description={getErrorMessage(attachmentsQuery.error)}
        action={
          <Button variant="ghost" onClick={() => void attachmentsQuery.refetch()}>
            Spróbuj ponownie
          </Button>
        }
      />
    );
  } else if (attachments.length === 0) {
    content = <p className={styles.empty}>Do tej oferty nie dodano jeszcze żadnych plików.</p>;
  } else {
    content = (
      <ul className={styles.list}>
        {attachments.map((attachment) => {
          const isPdf = attachment.contentType === 'application/pdf';
          const Icon = isPdf ? FileText : FileImage;
          const busy = loadingFileId === attachment.id;
          return (
            <li key={attachment.id} className={styles.item}>
              <Icon className={styles.fileIcon} size={20} strokeWidth={1.75} aria-hidden="true" />
              <div className={styles.info}>
                <span className={styles.name} title={attachment.fileName}>
                  {attachment.fileName}
                </span>
                <span className={styles.meta}>
                  {getFileTypeLabel(attachment.contentType)} · {formatFileSize(attachment.fileSize)}{' '}
                  · dodano {formatDateTime(attachment.createdAt)}
                </span>
              </div>
              <div className={styles.actions}>
                {canPreview(attachment.contentType) && (
                  <IconButton
                    label={`Podgląd: ${attachment.fileName}`}
                    disabled={busy}
                    onClick={() => void preview(attachment)}
                  >
                    <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                  </IconButton>
                )}
                <IconButton
                  label={`Pobierz: ${attachment.fileName}`}
                  disabled={busy}
                  onClick={() => void download(attachment)}
                >
                  <Download size={16} strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
                {editable && (
                  <IconButton
                    label={`Usuń: ${attachment.fileName}`}
                    onClick={() => setToDelete(attachment)}
                  >
                    <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                  </IconButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <SectionCard title={editable ? 'Załączniki' : 'Dokumenty i załączniki'} icon={Paperclip}>
      {editable && (
        <>
          <AttachmentPicker
            onSelect={(files) => void handleFiles(files)}
            busy={upload.isPending}
            busyLabel="Przesyłanie…"
          />
          <p className={styles.note}>Zmiany w załącznikach zapisują się od razu.</p>
        </>
      )}

      <UploadIssuesAlert issues={uploadIssues} />
      {fileError && (
        <p className={styles.error} role="alert">
          {fileError}
        </p>
      )}

      {content}

      <ConfirmDialog
        open={toDelete !== null}
        title="Usunąć plik?"
        confirmLabel="Usuń plik"
        pendingLabel="Usuwanie…"
        isPending={remove.isPending}
        onConfirm={() => void confirmDelete()}
        onClose={closeDelete}
      >
        {toDelete && (
          <p>
            Plik <strong>{toDelete.fileName}</strong> zostanie trwale usunięty z oferty. Tej
            operacji nie można cofnąć.
          </p>
        )}
        {deleteError && (
          <p className={styles.error} role="alert">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </SectionCard>
  );
}
