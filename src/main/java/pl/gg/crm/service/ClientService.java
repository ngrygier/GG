package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import pl.gg.crm.dto.PageResponse;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientFilter;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientAddressRepository;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.specification.ClientSpecifications;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Logika modułu klientów. Uprawnienia i walidacja argumentów ({@code @Validated}) są sprawdzane tutaj
 * (a nie tylko w kontrolerze), żeby chroniły też wywołania z innych modułów.
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClientService {

    static final String RESOURCE = "Client";

    private final ClientRepository clientRepository;
    private final ClientAddressRepository clientAddressRepository;
    private final ClientMapper clientMapper;

    @PreAuthorize("hasAuthority('CLIENT_CREATE')")
    @Transactional
    public ClientResponseDTO create(@NotNull @Valid ClientCreateRequestDTO request) {
        Client client = clientMapper.toEntity(request);
        // PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano.
        client.setCreatedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));
        Client saved = clientRepository.save(client);
        return clientMapper.toResponse(saved, saved.getAddresses());
    }

    @PreAuthorize("hasAuthority('CLIENT_READ')")
    public ClientResponseDTO getById(Integer id) {
        Client client = getWithAddresses(id);
        return clientMapper.toResponse(client, client.getAddresses());
    }

    /**
     * Lista, filtrowanie i wyszukiwanie w jednym miejscu: filtry i {@code q} są łączone AND w jednej
     * specyfikacji, a paginacja i sortowanie dotyczą wyniku końcowego.
     */
    @PreAuthorize("hasAuthority('CLIENT_READ')")
    public PageResponse<ClientResponseDTO> find(@NotNull @Valid ClientFilter filter, Pageable pageable) {
        return toPageResponse(clientRepository.findAll(ClientSpecifications.fromFilter(filter), pageable));
    }

    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public ClientResponseDTO update(Integer id, @NotNull @Valid ClientUpdateRequestDTO request) {
        Client client = getWithAddresses(id);
        clientMapper.applyUpdate(client, request);
        return clientMapper.toResponse(client, client.getAddresses());
    }

    /** Zmienia tylko status; pozostałe dane klienta zostają bez zmian. */
    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public ClientResponseDTO updateStatus(Integer id, @NotNull @Valid ClientStatusRequestDTO request) {
        Client client = getWithAddresses(id);
        client.setIsActive(request.active());
        return clientMapper.toResponse(client, client.getAddresses());
    }

    /**
     * Usuwa klienta razem z adresami. Klient z ofertami, projektami lub prowizjami projektantów nie jest usuwany
     * (409) - te dane są historią biznesową i nie kaskadujemy na nie usunięcia.
     */
    @PreAuthorize("hasAuthority('CLIENT_DELETE')")
    @Transactional
    public void delete(Integer id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));

        List<String> blockers = new ArrayList<>();
        if (clientRepository.hasOffers(id)) {
            blockers.add("offers");
        }
        if (clientRepository.hasProjects(id)) {
            blockers.add("projects");
        }
        if (clientRepository.hasDesignerCommissions(id)) {
            blockers.add("designer commissions");
        }
        if (!blockers.isEmpty()) {
            throw new BusinessRuleViolationException(
                    RESOURCE + " " + id + " cannot be deleted because it has related " + String.join(", ", blockers));
        }

        clientRepository.delete(client);
        // Flush tutaj: równoległe dodanie np. oferty da DataIntegrityViolationException (-> 409) w tej metodzie.
        clientRepository.flush();
    }

    Client getWithAddresses(Integer id) {
        return clientRepository.findWithAddressesById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    /** Adresy całej strony jednym zapytaniem - bez N+1 i bez stronicowania w pamięci przy JOIN FETCH. */
    private PageResponse<ClientResponseDTO> toPageResponse(Page<Client> page) {
        List<Integer> ids = page.getContent().stream().map(Client::getId).toList();
        Map<Integer, List<ClientAddress>> addressesByClient = ids.isEmpty()
                ? Map.of()
                : clientAddressRepository.findByClientIdInOrderByIdAsc(ids).stream()
                .collect(Collectors.groupingBy(address -> address.getClient().getId()));
        return PageResponse.from(page.map(client ->
                clientMapper.toResponse(client, addressesByClient.getOrDefault(client.getId(), List.of()))));
    }
}
