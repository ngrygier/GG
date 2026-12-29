import { isApiError } from '@/api/ApiError';
import { getErrorMessage } from '@/api/errorMessages';
import { uploadOfferAttachment } from './api';

/**
 * Reguły załączników z `OfferAttachmentService` i `application.yml`: PDF, JPG i PNG (typ backend rozpoznaje
 * po zawartości pliku), najwyżej 10 MB (`spring.servlet.multipart.max-file-size`).
 */
export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'] as const;

/** Wartość `accept` pola wyboru pliku. */
export const ATTACHMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

/** Błąd pliku wykryty przed wysłaniem albo `undefined`, gdy plik można wysłać. */
export function validateAttachmentFile(file: File): string | undefined {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(extension)) {
    return 'Nieprawidłowy format pliku. Dozwolone są pliki PDF, JPG i PNG.';
  }
  if (file.size === 0) {
    return 'Plik jest pusty.';
  }
  if (file.size > MAX_ATTACHMENT_SIZE) {
    return 'Plik jest za duży. Maksymalny rozmiar to 10 MB.';
  }
  return undefined;
}

/** Komunikat dla nieudanego `POST /api/offers/{id}/attachments`. */
export function describeUploadError(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 413) {
      return 'Plik jest za duży. Maksymalny rozmiar to 10 MB.';
    }
    const detail = error.problem.detail ?? '';
    if (/Only PDF, JPG and PNG/.test(detail)) {
      return 'Nieprawidłowy format pliku. Dozwolone są pliki PDF, JPG i PNG.';
    }
    if (/File name must have/.test(detail)) {
      return 'Nazwa pliku jest za długa (maks. 255 znaków).';
    }
    if (error.isNotFound) {
      return 'Ta oferta już nie istnieje.';
    }
  }
  return getErrorMessage(error);
}

/** Podgląd w przeglądarce jest możliwy dla PDF i obrazów. */
export function canPreview(contentType: string): boolean {
  return contentType === 'application/pdf' || contentType.startsWith('image/');
}

/** Krótka nazwa typu do listy, np. `PDF`. */
export function getFileTypeLabel(contentType: string): string {
  if (contentType === 'application/pdf') {
    return 'PDF';
  }
  if (contentType === 'image/jpeg') {
    return 'JPG';
  }
  if (contentType === 'image/png') {
    return 'PNG';
  }
  return contentType;
}

/** Zapis pliku na dysku przez tymczasowy link (treść pobrana wcześniej z tokenem). */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Czas, po którym zwalniamy adres podglądu - karta zdąży wczytać plik. */
const PREVIEW_URL_LIFETIME_MS = 60_000;

/**
 * Podgląd w nowej karcie. Kartę otwieramy od razu po kliknięciu (inaczej przeglądarka może zablokować
 * okno otwarte po `await`), a adres pliku ustawiamy, gdy treść jest już pobrana.
 *
 * @returns `false`, gdy przeglądarka zablokowała nowe okno
 */
export async function openPreview(
  load: () => Promise<Blob>,
  contentType: string,
): Promise<boolean> {
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) {
    return false;
  }
  try {
    const blob = await load();
    // Typ z listy załączników - odpowiedź może mieć inny nagłówek po drodze przez proxy.
    const url = URL.createObjectURL(new Blob([blob], { type: contentType }));
    previewWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), PREVIEW_URL_LIFETIME_MS);
    return true;
  } catch (error) {
    previewWindow.close();
    throw error;
  }
}

/** Plik, którego nie udało się dodać, z powodem. */
export interface UploadIssue {
  fileName: string;
  message: string;
}

export interface UploadResult {
  added: number;
  issues: UploadIssue[];
}

/** Odmiana "plik" po liczebniku: 1 plik, 2 pliki, 5 plików. */
export function pluralizeFiles(count: number): string {
  if (count === 1) {
    return 'plik';
  }
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'pliki' : 'plików';
}

/** Podział wybranych plików na poprawne i odrzucone przed wysłaniem. */
export function splitValidFiles(files: readonly File[]): { valid: File[]; issues: UploadIssue[] } {
  const valid: File[] = [];
  const issues: UploadIssue[] = [];
  for (const file of files) {
    const message = validateAttachmentFile(file);
    if (message) {
      issues.push({ fileName: file.name, message });
    } else {
      valid.push(file);
    }
  }
  return { valid, issues };
}

/**
 * Wysyła pliki do oferty. Backend przyjmuje jeden plik na żądanie, więc wysyłamy je po kolei; błąd jednego
 * pliku nie przerywa pozostałych. Jedyne miejsce wysyłania załączników - używają go tworzenie i edycja.
 */
export async function uploadAttachmentFiles(
  offerId: number,
  files: readonly File[],
): Promise<UploadResult> {
  const { valid, issues } = splitValidFiles(files);
  let added = 0;
  for (const file of valid) {
    try {
      await uploadOfferAttachment(offerId, file);
      added += 1;
    } catch (error) {
      issues.push({ fileName: file.name, message: describeUploadError(error) });
    }
  }
  return { added, issues };
}
