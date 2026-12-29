import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { offerEditPath, offerPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { pluralizeFiles } from '../attachmentFiles';
import { OfferForm } from '../components/OfferForm';
import { PendingAttachmentsField } from '../components/PendingAttachmentsField';
import { useUploadOfferAttachments } from '../hooks/useOfferAttachments';
import { useCreateOffer } from '../hooks/useOffers';
import { getListBackTarget, type OffersNavigationState } from '../navigation';
import {
  createEmptyOfferForm,
  toOfferRequest,
  toSubmitFailure,
  type OfferFormValues,
} from '../offerForm';
import styles from './OfferPage.module.scss';

/**
 * Tworzenie oferty (`POST /api/offers`), a potem wysłanie wybranych załączników do nowej oferty (po jednym
 * pliku na żądanie). Gdy któregoś pliku nie udało się dodać, oferta już istnieje - przechodzimy do jej edycji,
 * gdzie widać, których plików brakuje, i można je dodać ponownie.
 */
export function OfferCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const backTo = getListBackTarget(location.state);
  const createOffer = useCreateOffer();
  const uploadAttachments = useUploadOfferAttachments();
  const [initialValues] = useState(createEmptyOfferForm);
  const [files, setFiles] = useState<File[]>([]);

  const handleSubmit = async (values: OfferFormValues) => {
    let offerId: number;
    try {
      offerId = (await createOffer.mutateAsync(toOfferRequest(values))).id;
    } catch (error) {
      return toSubmitFailure(error);
    }

    // replace: "wstecz" nie wraca do wypełnionego formularza.
    if (files.length === 0) {
      showToast('Oferta została utworzona.');
      navigate(offerPath(offerId), { replace: true, state: { from: backTo } });
      return undefined;
    }

    const { added, issues } = await uploadAttachments.mutateAsync({ offerId, files }).catch(() => ({
      added: 0,
      issues: files.map((file) => ({
        fileName: file.name,
        message: 'Nie udało się przesłać pliku.',
      })),
    }));

    if (issues.length === 0) {
      showToast(`Oferta została utworzona. Dodano ${added} ${pluralizeFiles(added)}.`);
      navigate(offerPath(offerId), { replace: true, state: { from: backTo } });
    } else {
      showToast('Oferta została utworzona, ale nie wszystkie pliki zostały dodane.');
      const state: OffersNavigationState = { from: backTo, uploadIssues: issues };
      navigate(offerEditPath(offerId), { replace: true, state });
    }
    return undefined;
  };

  return (
    <Card grow className={styles.card}>
      <BackLink to={backTo}>Powrót do listy ofert</BackLink>
      <h1 className={styles.title}>Nowa oferta</h1>
      <OfferForm
        initialValues={initialValues}
        submitLabel="Utwórz ofertę"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
        renderExtraSections={(disabled) => (
          <PendingAttachmentsField files={files} onChange={setFiles} disabled={disabled} />
        )}
      />
    </Card>
  );
}
