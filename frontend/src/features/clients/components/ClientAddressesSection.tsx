import { useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionCard } from '@/components/ui/SectionCard';
import { describeAddressError, type AddressErrorInfo } from '../addressError';
import {
  CLIENT_LIMITS,
  createEmptyAddress,
  toAddressFormValues,
  type AddressFormValues,
} from '../clientForm';
import { formatCity, formatStreet, getAddressTitle } from '../format';
import { useRefreshClient } from '../hooks/useClient';
import { useDeleteClientAddress } from '../hooks/useDeleteClientAddress';
import type { Client, ClientAddress } from '../types';
import { AddressEditor } from './AddressEditor';
import styles from './ClientAddressesSection.module.scss';

interface OpenEditor {
  /** `null` = nowy adres. */
  addressId: number | null;
  values: AddressFormValues;
}

interface Notice {
  tone: 'success' | 'error';
  text: string;
}

interface ClientAddressesSectionProps {
  client: Client;
  /** Otwarcie / zamknięcie formularza adresu - strona edycji nie wychodzi wtedy z niezapisanym adresem. */
  onEditingChange: (isEditing: boolean) => void;
}

/**
 * Adresy istniejącego klienta (`/api/clients/{id}/addresses`): dodawanie, edycja i usuwanie. Każda zmiana jest
 * zapisywana od razu, niezależnie od formularza danych klienta. Naraz otwarty jest jeden formularz adresu.
 */
export function ClientAddressesSection({ client, onEditingChange }: ClientAddressesSectionProps) {
  const [editor, setEditor] = useState<OpenEditor | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<ClientAddress | null>(null);
  const [deleteError, setDeleteError] = useState<AddressErrorInfo | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const refreshClient = useRefreshClient(client.id);
  const deleteMutation = useDeleteClientAddress(client.id);

  const { addresses } = client;
  const isLimitReached = addresses.length >= CLIENT_LIMITS.addresses;
  const isBusy = editor !== null || loadingId !== null;

  const openEditor = (next: OpenEditor) => {
    setNotice(null);
    setEditor(next);
    onEditingChange(true);
  };

  const closeEditor = (nextNotice: Notice | null = null) => {
    setEditor(null);
    setNotice(nextNotice);
    onEditingChange(false);
  };

  /** Przed edycją pobieramy aktualne dane - PUT zastępuje cały adres, więc stara nazwa nadpisałaby nowszą. */
  const startEdit = async (addressId: number) => {
    setNotice(null);
    setLoadingId(addressId);
    try {
      const fresh = await refreshClient();
      const address = fresh.addresses.find((candidate) => candidate.id === addressId);
      if (address) {
        openEditor({ addressId, values: toAddressFormValues(address) });
      } else {
        setNotice({ tone: 'error', text: 'Ten adres nie istnieje - został już usunięty.' });
      }
    } catch (error) {
      setNotice({ tone: 'error', text: describeAddressError(error).message });
    }
    setLoadingId(null);
  };

  /** Dane na ekranie są nieaktualne - komunikat zostaje, a adresy pobierają się od nowa. */
  const handleOutdated = (message: string) => {
    closeEditor({ tone: 'error', text: message });
    refreshClient().catch(() => undefined);
  };

  const closeDeleteDialog = () => {
    if (deleteError?.outdated) {
      refreshClient().catch(() => undefined);
    }
    setToDelete(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!toDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(toDelete.id);
      setToDelete(null);
      setNotice({ tone: 'success', text: 'Adres został usunięty.' });
    } catch (error) {
      setDeleteError(describeAddressError(error));
    }
  };

  const renderEditor = ({ addressId, values }: OpenEditor, title: string) => (
    <AddressEditor
      clientId={client.id}
      addressId={addressId}
      title={title}
      initialValues={values}
      onSaved={() =>
        closeEditor({
          tone: 'success',
          text: addressId === null ? 'Adres został dodany.' : 'Adres został zapisany.',
        })
      }
      onCancel={() => closeEditor()}
      onOutdated={handleOutdated}
    />
  );

  return (
    <SectionCard title="Adresy" icon={MapPin}>
      <div className={styles.content}>
        <p className={styles.hint}>
          Zmiany adresów zapisują się od razu, niezależnie od pozostałych danych klienta.
        </p>

        {notice && (
          <p
            className={notice.tone === 'error' ? styles.error : styles.success}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </p>
        )}

        {addresses.length === 0 && !editor && (
          <p className={styles.empty}>Klient nie ma jeszcze adresu.</p>
        )}

        {addresses.length > 0 && (
          <ul className={styles.list}>
            {addresses.map((address, index) => {
              const title = getAddressTitle(addresses, index);
              return (
                <li key={address.id}>
                  {editor?.addressId === address.id ? (
                    renderEditor(editor, title)
                  ) : (
                    <div className={styles.address}>
                      <div className={styles.details}>
                        <h3 className={styles.name}>{title}</h3>
                        <p>
                          {formatStreet(address)}, {formatCity(address)}
                        </p>
                      </div>
                      <div className={styles.actions}>
                        <Button
                          variant="ghost"
                          icon={<Pencil size={14} />}
                          aria-label={`Edytuj: ${title}`}
                          disabled={isBusy}
                          onClick={() => void startEdit(address.id)}
                        >
                          {loadingId === address.id ? 'Wczytywanie…' : 'Edytuj'}
                        </Button>
                        <Button
                          variant="ghost"
                          icon={<Trash2 size={14} />}
                          aria-label={`Usuń: ${title}`}
                          disabled={isBusy}
                          onClick={() => {
                            setNotice(null);
                            setToDelete(address);
                          }}
                        >
                          Usuń
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {editor?.addressId === null ? (
          renderEditor(editor, 'Nowy adres')
        ) : (
          <div>
            <Button
              variant="ghost"
              icon={<Plus size={14} />}
              disabled={isBusy || isLimitReached}
              onClick={() => openEditor({ addressId: null, values: createEmptyAddress() })}
            >
              Dodaj adres
            </Button>
            {isLimitReached && (
              <p className={styles.hint}>Osiągnięto limit {CLIENT_LIMITS.addresses} adresów.</p>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title={deleteError?.outdated ? 'Nie można usunąć adresu' : 'Usunąć adres?'}
        confirmLabel="Usuń adres"
        pendingLabel="Usuwanie…"
        isPending={deleteMutation.isPending}
        hideConfirm={deleteError?.outdated}
        onConfirm={() => void confirmDelete()}
        onClose={closeDeleteDialog}
      >
        {toDelete && !deleteError?.outdated && (
          <p>
            Adres{' '}
            <strong>
              {toDelete.label && `${toDelete.label}: `}
              {formatStreet(toDelete)}, {formatCity(toDelete)}
            </strong>{' '}
            zostanie trwale usunięty. Tej operacji nie można cofnąć.
          </p>
        )}
        {deleteError && (
          <p className={styles.error} role="alert">
            {deleteError.message}
          </p>
        )}
      </ConfirmDialog>
    </SectionCard>
  );
}
