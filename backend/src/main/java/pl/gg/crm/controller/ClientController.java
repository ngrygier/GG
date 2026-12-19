package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.service.ClientService;

import java.net.URI;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
public class ClientController {

    /** Min. 2 znaki po przycięciu spacji - samo {@code @Size(min = 2)} przepuściłoby np. {@code "a "}. */
    static final String MIN_TWO_CHARACTERS = "(?s)\\s*\\S.*\\S\\s*";

    /**
     * Filtr telefonu musi zawierać cyfrę, ale pusty parametr ({@code ?phone=}) jest pomijany jak pozostałe filtry -
     * Spring przekazuje go jako {@code ""}, a nie {@code null}.
     */
    static final String CONTAINS_DIGIT_OR_BLANK = "\\s*|.*\\d.*";

    private final ClientService clientService;

    @PostMapping
    public ResponseEntity<ClientResponseDTO> create(@Valid @RequestBody ClientCreateRequestDTO request) {
        ClientResponseDTO created = clientService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public ClientResponseDTO getById(@PathVariable Integer id) {
        return clientService.getById(id);
    }

    /**
     * Lista klientów z paginacją i opcjonalnymi filtrami łączonymi AND, np.
     * {@code ?name=kow&city=krak&type=INDIVIDUAL&active=true&page=0&size=20&sort=lastName,desc}.
     * Tekst - fragment bez rozróżniania wielkości liter, {@code phone} - po cyfrach,
     * daty {@code yyyy-MM-dd} włącznie (Europe/Warsaw). Kryteria adresowe dotyczą tego samego adresu.
     * {@code designerId} - klienci poleceni przez projektanta.
     * Zwraca jedną stronę ({@link PageResponse}); bez {@code sort} najnowsi klienci pierwsi
     * ({@link ClientService#DEFAULT_SORT}), sortować można po {@link ClientService#SORTABLE_FIELDS}:
     * {@code sortName,asc} - alfabetycznie A-Z, {@code createdAt,desc} - od najnowszych,
     * {@code createdAt,asc} - od najstarszych. Przy równych wartościach decyduje {@code id}.
     */
    @GetMapping
    public PageResponse<ClientResponseDTO> getClients(
            @RequestParam(required = false) @Size(max = 100) String name,
            @RequestParam(required = false) ClientType type,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @Size(max = 100) String email,
            @RequestParam(required = false) @Size(max = 20)
            @Pattern(regexp = CONTAINS_DIGIT_OR_BLANK, message = "must contain at least one digit") String phone,
            @RequestParam(required = false) @Size(max = 100) String city,
            @RequestParam(required = false) @Size(max = 100) String street,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) Integer designerId,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort) {
        return clientService.filterClients(name, type, active, email, phone, city, street,
                createdFrom, createdTo, q, designerId, pageable(page, size, sort));
    }

    /**
     * Wyszukiwanie tekstowe po imieniu, nazwisku, firmie, emailu, telefonie i adresie (także nazwie adresu
     * i kodzie pocztowym). Przyjmuje też wszystkie
     * filtry listy oraz {@code page}, {@code size} i {@code sort} - działa jak lista z obowiązkowym {@code q}
     * (min. 2 znaki) i zwraca jedną stronę wyników.
     */
    @GetMapping("/search")
    public PageResponse<ClientResponseDTO> searchClients(
            @RequestParam @Size(max = 100)
            @Pattern(regexp = MIN_TWO_CHARACTERS, message = "must contain at least 2 non-whitespace characters") String q,
            @RequestParam(required = false) @Size(max = 100) String name,
            @RequestParam(required = false) ClientType type,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @Size(max = 100) String email,
            @RequestParam(required = false) @Size(max = 20)
            @Pattern(regexp = CONTAINS_DIGIT_OR_BLANK, message = "must contain at least one digit") String phone,
            @RequestParam(required = false) @Size(max = 100) String city,
            @RequestParam(required = false) @Size(max = 100) String street,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
            @RequestParam(required = false) Integer designerId,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort) {
        return clientService.filterClients(name, type, active, email, phone, city, street,
                createdFrom, createdTo, q, designerId, pageable(page, size, sort));
    }

    @PutMapping("/{id}")
    public ClientResponseDTO update(@PathVariable Integer id, @Valid @RequestBody ClientUpdateRequestDTO request) {
        return clientService.update(id, request);
    }

    /** Przełączenie statusu bez wysyłania pełnych danych klienta, body: {@code {"active": false}}. */
    @PatchMapping("/{id}/status")
    public ClientResponseDTO updateStatus(@PathVariable Integer id, @Valid @RequestBody ClientStatusRequestDTO request) {
        return clientService.updateStatus(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        clientService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private static Pageable pageable(int page, int size, String sort) {
        return PageRequests.of(page, size, sort, ClientService.DEFAULT_SORT, ClientService.SORTABLE_FIELDS);
    }
}
