package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.dto.PageResponse;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientFilter;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.service.ClientService;

import java.net.URI;
import java.util.Set;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
public class ClientController {

    static final int MAX_PAGE_SIZE = 100;
    static final Set<String> SORTABLE_PROPERTIES =
            Set.of("id", "firstName", "lastName", "companyName", "email", "createdAt");

    /** Min. 2 znaki po przycięciu spacji - samo {@code @Size(min = 2)} przepuściłoby np. {@code "a "}. */
    static final String MIN_TWO_CHARACTERS = "(?s)\\s*\\S.*\\S\\s*";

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

    /** Lista z opcjonalnymi filtrami (AND), np. {@code ?name=kow&city=krak&type=INDIVIDUAL&page=0&size=20}. */
    @GetMapping
    public PageResponse<ClientResponseDTO> list(
            @Valid @ModelAttribute ClientFilter filter,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return clientService.find(filter, sanitize(pageable));
    }

    /**
     * Wyszukiwanie tekstowe po imieniu, nazwisku, firmie, emailu, telefonie i adresie. Przyjmuje też wszystkie
     * filtry listy - działa jak lista z obowiązkowym {@code q}.
     */
    @GetMapping("/search")
    public PageResponse<ClientResponseDTO> search(
            @RequestParam @Size(max = 100)
            @Pattern(regexp = MIN_TWO_CHARACTERS, message = "must contain at least 2 non-whitespace characters") String q,
            @Valid @ModelAttribute ClientFilter filter,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return clientService.find(filter, sanitize(pageable));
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

    private static Pageable sanitize(Pageable pageable) {
        return PageRequests.sanitize(pageable, SORTABLE_PROPERTIES, MAX_PAGE_SIZE);
    }
}
