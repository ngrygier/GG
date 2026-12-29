import { useState } from 'react';
import { FileImage, FileText, Paperclip, X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { splitValidFiles, type UploadIssue } from '../attachmentFiles';
import { formatFileSize } from '../format';
import { AttachmentPicker } from './AttachmentPicker';
import styles from './Attachments.module.scss';
import { UploadIssuesAlert } from './UploadIssuesAlert';

interface PendingAttachmentsFieldProps {
  files: readonly File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

/**
 * Załączniki nowej oferty: pliki są tylko wybierane (i sprawdzane), a wysyła je strona tworzenia dopiero
 * po zapisaniu oferty, gdy znane jest jej id.
 */
export function PendingAttachmentsField({
  files,
  onChange,
  disabled,
}: PendingAttachmentsFieldProps) {
  const [issues, setIssues] = useState<UploadIssue[]>([]);

  const add = (selected: File[]) => {
    const { valid, issues: rejected } = splitValidFiles(selected);
    setIssues(rejected);
    onChange([...files, ...valid]);
  };

  const remove = (index: number) => onChange(files.filter((_, position) => position !== index));

  return (
    <SectionCard title="Załączniki" icon={Paperclip}>
      <AttachmentPicker onSelect={add} disabled={disabled} />
      <p className={styles.note}>Pliki zostaną dodane do oferty po jej utworzeniu.</p>
      <UploadIssuesAlert issues={issues} />
      {files.length === 0 ? (
        <p className={styles.empty}>Nie wybrano plików.</p>
      ) : (
        <ul className={styles.list}>
          {files.map((file, index) => {
            const Icon = file.name.toLowerCase().endsWith('.pdf') ? FileText : FileImage;
            return (
              <li
                key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                className={styles.item}
              >
                <Icon className={styles.fileIcon} size={20} strokeWidth={1.75} aria-hidden="true" />
                <div className={styles.info}>
                  <span className={styles.name} title={file.name}>
                    {file.name}
                  </span>
                  <span className={styles.meta}>{formatFileSize(file.size)}</span>
                </div>
                <IconButton
                  label={`Usuń z listy: ${file.name}`}
                  className={styles.removeButton}
                  disabled={disabled}
                  onClick={() => remove(index)}
                >
                  <X size={16} strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
