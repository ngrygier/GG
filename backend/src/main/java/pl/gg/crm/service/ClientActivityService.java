package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * Data aktywności klienta ({@code Client.activeSince}) - od kiedy klient ma przypisany projekt.
 *
 * <ul>
 *     <li>Pierwszy projekt klienta ustawia datę; kolejne jej nie zmieniają.</li>
 *     <li>Gdy klient straci ostatni projekt (przeniesienie do innego klienta, w przyszłości usunięcie), data jest
 *         zerowana - klient bez projektów nie ma daty aktywności.</li>
 * </ul>
 *
 * <p>Wywołuje ją moduł projektów przy każdej zmianie przypisania projektu do klienta. Uprawnienia sprawdza
 * wywołujący (np. {@code PROJECT_UPDATE}), dlatego tu nie ma {@code @PreAuthorize}. Metody wymagają trwającej
 * transakcji, bo blokady wierszy klientów trzymamy do jej końca.
 *
 * <p>Kolejność: {@link #lockClients} przed zmianą projektu, {@link #projectMoved} po niej. Blokada klientów
 * serializuje równoległe przeniesienia projektów, więc sprawdzenie "czy klient ma jeszcze projekty" widzi
 * zatwierdzone zmiany innych transakcji (np. A traci projekt, a równolegle dostaje inny - data zostaje).
 *
 * <p>TODO: tworzenie projektu ma wywołać {@link #lockClients} i {@link #projectAssigned}, usuwanie -
 * {@link #lockClients} i {@link #projectUnassigned} (po usunięciu projektu).
 */
@Service
@RequiredArgsConstructor
@Transactional(propagation = Propagation.MANDATORY)
public class ClientActivityService {

    private final ClientRepository clientRepository;

    /**
     * Blokuje wiersze klientów ({@code SELECT ... FOR UPDATE}) do końca transakcji, rosnąco po {@code id}, żeby dwie
     * transakcje blokujące tych samych klientów nie zakleszczyły się. Pomija {@code null} i powtórzenia.
     */
    public void lockClients(Integer... clientIds) {
        Stream.of(clientIds)
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .forEach(id -> clientRepository.findByIdForUpdate(id)
                        .orElseThrow(() -> new ResourceNotFoundException(ClientService.RESOURCE, id)));
    }

    /** Projekt został przeniesiony od klienta {@code fromClientId} do {@code toClientId}. */
    public void projectMoved(Integer fromClientId, Integer toClientId) {
        if (Objects.equals(fromClientId, toClientId)) {
            return;
        }
        projectAssigned(toClientId);
        projectUnassigned(fromClientId);
    }

    /** Klient dostał projekt - pierwszy projekt ustawia datę aktywności, kolejne jej nie zmieniają. */
    public void projectAssigned(Integer clientId) {
        // PostgreSQL przechowuje mikrosekundy - jak createdAt klienta.
        clientRepository.markActiveSinceIfAbsent(clientId, Instant.now().truncatedTo(ChronoUnit.MICROS));
    }

    /** Klient stracił projekt (zmiana musi być już zapisana w kontekście) - bez projektów data jest zerowana. */
    public void projectUnassigned(Integer clientId) {
        clientRepository.clearActiveSinceIfNoProjects(clientId);
    }
}
