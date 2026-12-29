import { useRef } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ATTACHMENT_ACCEPT } from '../attachmentFiles';
import styles from './Attachments.module.scss';

interface AttachmentPickerProps {
  onSelect: (files: File[]) => void;
  disabled?: boolean;
  /** Etykieta przycisku w trakcie przesyłania. */
  busyLabel?: string;
  busy?: boolean;
}

/** Wybór jednego lub kilku plików (PDF, JPG, PNG) z podpowiedzią o limicie rozmiaru. */
export function AttachmentPicker({ onSelect, disabled, busy, busyLabel }: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.toolbar}>
      <p className={styles.hint}>
        PDF, JPG lub PNG, maks. 10 MB na plik. Można wybrać kilka plików.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ATTACHMENT_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Pozwala wybrać ten sam plik ponownie (np. po błędzie).
          event.target.value = '';
          if (files.length > 0) {
            onSelect(files);
          }
        }}
      />
      <Button
        variant="ghost"
        icon={<Upload size={14} strokeWidth={2} />}
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy && busyLabel ? busyLabel : 'Dodaj pliki'}
      </Button>
    </div>
  );
}
