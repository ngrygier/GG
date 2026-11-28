package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.dto.PageResponse;
import pl.gg.crm.dto.client.ClientCreateRequest;
import pl.gg.crm.dto.client.ClientResponse;
import pl.gg.crm.dto.client.ClientUpdateRequest;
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

    private final ClientService clientService;

    @PostMapping
    public ResponseEntity<ClientResponse> create(@Valid @RequestBody ClientCreateRequest request) {
        ClientResponse created = clientService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public ClientResponse getById(@PathVariable Integer id) {
        return clientService.getById(id);
    }

    @GetMapping
    public PageResponse<ClientResponse> list(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return clientService.findAll(sanitize(pageable));
    }

    @PutMapping("/{id}")
    public ClientResponse update(@PathVariable Integer id, @Valid @RequestBody ClientUpdateRequest request) {
        return clientService.update(id, request);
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
