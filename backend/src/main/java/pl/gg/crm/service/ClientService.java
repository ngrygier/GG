package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.DesignerRepository;
import pl.gg.crm.repository.specification.ClientSpecifications;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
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

    /** Domyślna kolejność listy: najnowsi klienci pierwsi, {@code id} jako drugi klucz dla stabilnej kolejności. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id"));

    /**
     * Pola, po których można sortować listę parametrem {@code sort}. {@code sortName} - alfabetycznie po nazwie
     * klienta (firma po nazwie firmy, osoba po nazwisku i imieniu, jedna wspólna lista).
     */
    public static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "createdAt", "sortName", "lastName", "firstName", "companyName", "email");

    static final LocalDate MIN_DATE = LocalDate.of(1900, 1, 1);
    static final LocalDate MAX_DATE = LocalDate.of(9999, 12, 31);

    private final ClientRepository clientRepository;
    private final DesignerRepository designerRepository;
    private final ClientMapper clientMapper;

    @PreAuthorize("hasAuthority('CLIENT_CREATE')")
    @Transactional
    public ClientResponseDTO create(@NotNull @Valid ClientCreateRequestDTO request) {
        Client client = clientMapper.toEntity(request);
        client.setDesigner(findDesignerOrNull(request.designerId()));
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
     * Strona listy klientów z opcjonalnymi filtrami łączonymi AND (puste parametry są pomijane); {@code q} to
     * wyszukiwanie tekstowe po wielu polach naraz. Zwraca jedną stronę pasujących klientów razem z adresami,
     * w kolejności z {@code pageable} (kontroler podaje {@link #DEFAULT_SORT}, gdy nie wybrano sortowania).
     */
    @PreAuthorize("hasAuthority('CLIENT_READ')")
    public PageResponse<ClientResponseDTO> filterClients(String name,
                                                         ClientType type,
                                                         Boolean active,
                                                         String email,
                                                         String phone,
                                                         String city,
                                                         String street,
                                                         LocalDate createdFrom,
                                                         LocalDate createdTo,
                                                         String q,
                                                         Integer designerId,
                                                         @NotNull Pageable pageable) {
        validateCreatedRange(createdFrom, createdTo);

        Specification<Client> spec = Specification.unrestricted();
        if (hasText(name)) {
            spec = spec.and(ClientSpecifications.nameContains(name));
        }
        if (type != null) {
            spec = spec.and(ClientSpecifications.hasType(type));
        }
        if (active != null) {
            spec = spec.and(ClientSpecifications.isActive(active));
        }
        if (hasText(email)) {
            spec = spec.and(ClientSpecifications.emailContains(email));
        }
        if (hasText(phone)) {
            spec = spec.and(ClientSpecifications.phoneContains(phone));
        }
        if (hasText(city) || hasText(street)) {
            spec = spec.and(ClientSpecifications.hasAddressMatching(city, street));
        }
        if (createdFrom != null) {
            spec = spec.and(ClientSpecifications.createdFrom(createdFrom));
        }
        if (createdTo != null) {
            spec = spec.and(ClientSpecifications.createdTo(createdTo));
        }
        if (hasText(q)) {
            spec = spec.and(ClientSpecifications.matchesQuery(q));
        }
        if (designerId != null) {
            spec = spec.and(ClientSpecifications.hasDesigner(designerId));
        }

        Page<Client> page = clientRepository.findAll(spec, pageable);
        Map<Integer, Client> withAddresses = loadWithAddresses(page.getContent());
        return PageResponse.from(page, client -> {
            // getOrDefault: klient usunięty między zapytaniami zostaje na stronie (jego adresy dociągnie lazy loading).
            Client loaded = withAddresses.getOrDefault(client.getId(), client);
            return clientMapper.toResponse(loaded, loaded.getAddresses());
        });
    }

    /**
     * Drugi krok listy: adresy klientów ze strony jednym zapytaniem. Paginacja razem z JOIN FETCH kolekcji
     * odbywałaby się w pamięci (HHH90003004), więc najpierw pobieramy stronę klientów, a potem ich adresy.
     * Kolejność strony bierzemy z pierwszego zapytania - tu zwracamy tylko mapę po {@code id}.
     */
    private Map<Integer, Client> loadWithAddresses(List<Client> clients) {
        if (clients.isEmpty()) {
            return Map.of();
        }
        List<Integer> ids = clients.stream().map(Client::getId).toList();
        return clientRepository.findAllWithAddressesByIdIn(ids).stream()
                .collect(Collectors.toMap(Client::getId, Function.identity(), (first, duplicate) -> first));
    }

    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public ClientResponseDTO update(Integer id, @NotNull @Valid ClientUpdateRequestDTO request) {
        Client client = getWithAddresses(id);
        // projektanta sprawdzamy przed zmianą klienta - przy 404 klient zostaje nietknięty
        Designer designer = findDesignerOrNull(request.designerId());
        clientMapper.applyUpdate(client, request);
        client.setDesigner(designer);
        return clientMapper.toResponse(client, client.getAddresses());
    }

    /** {@code null} = klient bez projektanta; nieistniejący projektant daje 404. */
    private Designer findDesignerOrNull(Integer designerId) {
        if (designerId == null) {
            return null;
        }
        return designerRepository.findById(designerId)
                .orElseThrow(() -> new ResourceNotFoundException("Designer", designerId));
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

    private static void validateCreatedRange(LocalDate createdFrom, LocalDate createdTo) {
        if (!isSupported(createdFrom) || !isSupported(createdTo)) {
            throw new InvalidRequestException("createdFrom and createdTo must be between " + MIN_DATE + " and " + MAX_DATE);
        }
        if (createdFrom != null && createdTo != null && createdFrom.isAfter(createdTo)) {
            throw new InvalidRequestException("createdFrom must not be after createdTo");
        }
    }

    /** Zakres obsługiwany przez obliczenia na datach i typ timestamp w PostgreSQL. */
    private static boolean isSupported(LocalDate date) {
        return date == null || (!date.isBefore(MIN_DATE) && !date.isAfter(MAX_DATE));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
