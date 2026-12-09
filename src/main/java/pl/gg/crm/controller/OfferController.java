package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.offer.OfferRequestDTO;
import pl.gg.crm.dto.offer.OfferResponseDTO;
import pl.gg.crm.service.OfferService;

import java.net.URI;

@RestController
@RequestMapping("/api/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    @GetMapping
    @PreAuthorize("hasAuthority('OFFER_READ')")
    public PageResponse<OfferResponseDTO> getOffers(
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        return offerService.getOffers(page, size, sort);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('OFFER_READ')")
    public OfferResponseDTO getOffer(@PathVariable Integer id) {
        return offerService.getOfferById(id);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('OFFER_CREATE')")
    public ResponseEntity<OfferResponseDTO> createOffer(
            @Valid @RequestBody OfferRequestDTO request,
            Authentication authentication
    ) {
        OfferResponseDTO created = offerService.createOffer(request, authentication);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('OFFER_UPDATE')")
    public OfferResponseDTO updateOffer(@PathVariable Integer id, @Valid @RequestBody OfferRequestDTO request) {
        return offerService.updateOffer(id, request);
    }

    // Nie ma jeszcze uprawnienia OFFER_DELETE, więc na razie usuwać może tylko właściciel
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<Void> deleteOffer(@PathVariable Integer id) {
        offerService.deleteOffer(id);
        return ResponseEntity.noContent().build();
    }
}
