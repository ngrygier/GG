package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.service.DesignerService;

import java.net.URI;
import java.util.List;
import java.util.stream.Stream;

/**
 * API modułu projektantów. Uprawnienia ({@code DESIGNER_*}) i reguły biznesowe sprawdza {@link DesignerService};
 * tutaj są tylko limity długości parametrów (jak kolumny w tabeli {@code designers}).
 *
 * <p>Pusty lub złożony z samych spacji parametr wyszukiwania kończy się 400 (z serwisu),
 * a puste filtry listy są pomijane.
 */
@RestController
@RequestMapping("/api/designers")
@RequiredArgsConstructor
public class DesignerController {

    private final DesignerService designerService;

    // ---------- CRUD ----------

    @PostMapping
    public ResponseEntity<DesignerResponseDTO> create(@Valid @RequestBody DesignerCreateRequestDTO request) {
        DesignerResponseDTO created = designerService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public DesignerResponseDTO getById(@PathVariable Integer id) {
        return designerService.getById(id);
    }

    /**
     * Lista projektantów. Bez filtrów - wszyscy; z filtrami (np. {@code ?companyName=studio&phoneNumber=600}) -
     * fragmenty łączone AND, bez rozróżniania wielkości liter.
     *
     * <p>Kolejność: {@code sort=id,desc} albo brak parametru - od najnowszych,
     * {@code sort=id,asc} - od najstarszych, {@code sort=lastName,asc|desc} - alfabetycznie,
     * firmy i osoby na jednej liście ({@link DesignerService#NAME_SORT}).
     */
    @GetMapping
    public List<DesignerResponseDTO> getDesigners(
            @RequestParam(required = false) @Size(max = 50) String firstName,
            @RequestParam(required = false) @Size(max = 50) String lastName,
            @RequestParam(required = false) @Size(max = 150) String companyName,
            @RequestParam(required = false) @Size(max = 100) String email,
            @RequestParam(required = false) @Size(max = 20) String phoneNumber,
            @RequestParam(required = false) String sort) {
        Sort order = parseSort(sort);
        if (allBlank(firstName, lastName, companyName, email, phoneNumber)) {
            return designerService.getAll(order);
        }
        return designerService.filter(firstName, lastName, companyName, email, phoneNumber, order);
    }

    /**
     * Zastępuje cały stan projektanta: pola pominięte w żądaniu, także {@code companyName} i {@code note},
     * są czyszczone. Ekran edycji musi odesłać wszystkie pola, nie tylko zmienione.
     */
    @PutMapping("/{id}")
    public DesignerResponseDTO update(@PathVariable Integer id, @Valid @RequestBody DesignerUpdateRequestDTO request) {
        return designerService.update(id, request);
    }

    /** 409, jeśli projektant ma prowizje. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        designerService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ---------- Wyszukiwanie ----------

    /** Fragment tekstu w imieniu, nazwisku, nazwie firmy, emailu lub telefonie, np. {@code ?q=kowal}. {@code sort} jak w liście. */
    @GetMapping("/search")
    public List<DesignerResponseDTO> search(
            @RequestParam @Size(max = 100) String q,
            @RequestParam(required = false) String sort) {
        return designerService.search(q, parseSort(sort));
    }

    @GetMapping("/search/first-name")
    public List<DesignerResponseDTO> searchByFirstName(@RequestParam @Size(max = 50) String firstName) {
        return designerService.searchByFirstName(firstName);
    }

    @GetMapping("/search/last-name")
    public List<DesignerResponseDTO> searchByLastName(@RequestParam @Size(max = 50) String lastName) {
        return designerService.searchByLastName(lastName);
    }

    /** Oba fragmenty są wymagane, np. {@code ?firstName=jan&lastName=kow}. */
    @GetMapping("/search/full-name")
    public List<DesignerResponseDTO> searchByFullName(
            @RequestParam @Size(max = 50) String firstName,
            @RequestParam @Size(max = 50) String lastName) {
        return designerService.searchByFullName(firstName, lastName);
    }

    @GetMapping("/search/email")
    public List<DesignerResponseDTO> searchByEmail(@RequestParam @Size(max = 100) String email) {
        return designerService.searchByEmail(email);
    }

    /** Separatory są ignorowane - {@code ?phoneNumber=600 123} znajdzie {@code 600123456}. */
    @GetMapping("/search/phone-number")
    public List<DesignerResponseDTO> searchByPhoneNumber(@RequestParam @Size(max = 20) String phoneNumber) {
        return designerService.searchByPhoneNumber(phoneNumber);
    }

    // ---------- Prowizje ----------

    /** Projektanci z co najmniej jedną prowizją u danego klienta. */
    @GetMapping("/by-commission-client/{clientId}")
    public List<DesignerResponseDTO> findByCommissionClient(@PathVariable Integer clientId) {
        return designerService.findByCommissionClient(clientId);
    }

    /** Projektanci z co najmniej jedną prowizją o danym statusie (bez rozróżniania wielkości liter). */
    @GetMapping("/by-commission-status")
    public List<DesignerResponseDTO> findByCommissionStatus(@RequestParam @Size(max = 30) String status) {
        return designerService.findByCommissionStatus(status);
    }

    private static Sort parseSort(String sort) {
        return PageRequests.parseSort(sort, DesignerService.DEFAULT_SORT, DesignerService.SORTABLE_FIELDS,
                DesignerService.SORT_ALIASES);
    }

    private static boolean allBlank(String... values) {
        return Stream.of(values).allMatch(value -> value == null || value.isBlank());
    }
}
