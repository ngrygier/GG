import type { UploadIssue } from '../attachmentFiles';
import styles from './Attachments.module.scss';

/** Lista plików, których nie dodano, z powodami (format, rozmiar, błąd serwera). */
export function UploadIssuesAlert({ issues }: { issues: readonly UploadIssue[] }) {
  if (issues.length === 0) {
    return null;
  }
  return (
    <div className={styles.error} role="alert">
      <p>Nie dodano {issues.length === 1 ? 'pliku' : 'plików'}:</p>
      <ul>
        {issues.map((issue, index) => (
          <li key={`${issue.fileName}-${index}`}>
            <strong>{issue.fileName}</strong> - {issue.message}
          </li>
        ))}
      </ul>
    </div>
  );
}
