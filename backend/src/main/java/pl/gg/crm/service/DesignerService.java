package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.DesignerMapper;
import pl.gg.crm.repository.DesignerRepository;
import pl.gg.crm.validation.PhoneNumbers;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Logika modułu projektantów: CRUD oraz wyszukiwanie i filtrowanie z {@link DesignerRepository}.
 * Uprawnienia ({@code DESIGNER_*}) i walidacja argumentów są sprawdzane tutaj, jak w {@link ClientService}.
 *
 * <p>Wyszukiwanie po fragmencie tekstu ignoruje wielkość liter. Telefony są zapisywane bez separatorów,
 * więc fragment numeru podany do wyszukiwania jest normalizowany tak samo.
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DesignerService {

    static final String RESOURCE = "Designer";

    /** Od najnowszych (id pochodzi z sekwencji). */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");

    /**
     * Alfabetycznie ({@code sort=lastName}): osoby po nazwisku i imieniu, a po nich firmy bez nazwiska po nazwie.
     * Firmy są na końcu także przy {@code desc} - stąd jawne {@code nullsLast}.
     */
    public static final Sort NAME_SORT = Sort.by(
            Sort.Order.by("lastName").nullsLast(),
            Sort.Order.by("firstNameWithLastName").nullsLast(),
            Sort.Order.by("companyName").nullsLast());

    /** Rozwinięcia pól dla {@link PageRequests#parseSort}. */
    public static final Map<String, Sort> SORT_ALIASES = Map.of("lastName", NAME_SORT);

    /**
     * Pola, po których można sortować listę parametrem {@code sort}: {@code id,desc} - od najnowszych (domyślnie),
     * {@code id,asc} - od najstarszych, {@code lastName,asc|desc} - alfabetycznie.
     */
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "lastName");

    private final DesignerRepository designerRepository;
    private final DesignerMapper designerMapper;

    // ---------- CRUD ----------

    @PreAuthorize("hasAuthority('DESIGNER_CREATE')")
    @Transactional
    public DesignerResponseDTO create(@NotNull @Valid DesignerCreateRequestDTO request) {
        Designer designer = designerMapper.toEntity(request);
        return designerMapper.toResponse(designerRepository.save(designer));
    }

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public DesignerResponseDTO getById(Integer id) {
        return designerMapper.toResponse(findOrThrow(id));
    }

    /** Wszyscy projektanci w podanej kolejności (kontroler podaje {@link #DEFAULT_SORT}, gdy nie wybrano sortowania). */
    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> getAll(Sort sort) {
        return toResponses(designerRepository.findAll(sort));
    }

    @PreAuthorize("hasAuthority('DESIGNER_UPDATE')")
    @Transactional
    public DesignerResponseDTO update(Integer id, @NotNull @Valid DesignerUpdateRequestDTO request) {
        Designer designer = findOrThrow(id);
        designerMapper.applyUpdate(designer, request);
        return designerMapper.toResponse(designer);
    }

    /** Projektant z prowizjami nie jest usuwany (409) - prowizje są historią rozliczeń. */
    @PreAuthorize("hasAuthority('DESIGNER_DELETE')")
    @Transactional
    public void delete(Integer id) {
        Designer designer = findOrThrow(id);
        if (designerRepository.hasCommissions(id)) {
            throw new BusinessRuleViolationException(
                    RESOURCE + " " + id + " cannot be deleted because it has related designer commissions");
        }
        designerRepository.delete(designer);
        // Flush tutaj: równolegle dodana prowizja da DataIntegrityViolationException (-> 409) w tej metodzie.
        designerRepository.flush();
    }

    // ---------- Wyszukiwanie (bez parametru sort - od najnowszych) ----------

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> searchByFirstName(String firstName) {
        return toResponses(designerRepository.findByFirstNameContainingIgnoreCase(
                requireText(firstName, "firstName"), DEFAULT_SORT));
    }

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> searchByLastName(String lastName) {
        return toResponses(designerRepository.findByLastNameContainingIgnoreCase(
                requireText(lastName, "lastName"), DEFAULT_SORT));
    }

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> searchByFullName(String firstName, String lastName) {
        return toResponses(designerRepository.findByFirstNameContainingIgnoreCaseAndLastNameContainingIgnoreCase(
                requireText(firstName, "firstName"), requireText(lastName, "lastName"), DEFAULT_SORT));
    }

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> searchByEmail(String email) {
        return toResponses(designerRepository.findByEmailContainingIgnoreCase(requireText(email, "email"), DEFAULT_SORT));
    }

    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> searchByPhoneNumber(String phoneNumber) {
        return toResponses(designerRepository.findByPhoneNumberContaining(
                normalizePhoneFragment(requireText(phoneNumber, "phoneNumber")), DEFAULT_SORT));
    }

    /** Wyszukiwanie tekstowe po imieniu, nazwisku, nazwie firmy, emailu lub telefonie naraz. */
    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> search(String phrase, Sort sort) {
        return toResponses(designerRepository.search(requireText(phrase, "phrase"), sort));
    }

    // ---------- Filtrowanie ----------

    /** Filtry łączone AND; puste parametry są pomijane, a bez żadnego filtra zwracani są wszyscy. */
    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> filter(
            String firstName, String lastName, String email, String phoneNumber, Sort sort) {
        String phone = trimToNull(phoneNumber);
        return toResponses(designerRepository.filter(
                trimToNull(firstName),
                trimToNull(lastName),
                trimToNull(email),
                phone == null ? null : normalizePhoneFragment(phone),
                sort));
    }

    /** Projektanci, którzy mają prowizję u danego klienta. */
    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> findByCommissionClient(@NotNull Integer clientId) {
        return toResponses(designerRepository.findByCommissionClientId(clientId, DEFAULT_SORT));
    }

    /** Projektanci, którzy mają prowizję o danym statusie (bez rozróżniania wielkości liter). */
    @PreAuthorize("hasAuthority('DESIGNER_READ')")
    public List<DesignerResponseDTO> findByCommissionStatus(String status) {
        return toResponses(designerRepository.findByCommissionStatus(requireText(status, "status"), DEFAULT_SORT));
    }

    // ---------- Pomocnicze ----------

    private Designer findOrThrow(Integer id) {
        return designerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    private List<DesignerResponseDTO> toResponses(List<Designer> designers) {
        return designers.stream().map(designerMapper::toResponse).toList();
    }

    /** Fragment numeru bez separatorów, jak zapisane numery ({@code "600 123"} -> {@code "600123"}). */
    private static String normalizePhoneFragment(String phoneNumber) {
        String normalized = PhoneNumbers.normalize(phoneNumber);
        if (normalized.isEmpty() || "+".equals(normalized)) {
            throw new InvalidRequestException("phoneNumber must contain digits");
        }
        return normalized;
    }

    private static String requireText(String value, String name) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            throw new InvalidRequestException(name + " must not be blank");
        }
        return trimmed;
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
