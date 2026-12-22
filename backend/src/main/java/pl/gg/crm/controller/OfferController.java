package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
import pl.gg.crm.dto.offer.OfferRequestDTO;
import pl.gg.crm.dto.offer.OfferResponseDTO;
import pl.gg.crm.dto.offer.OfferStatusRequestDTO;
import pl.gg.crm.enums.OfferStatus;
import pl.gg.crm.service.OfferService;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    /**
     * Lista z opcjonalnymi filtrami łączonymi AND (WF24), np.
     * {@code ?q=kowalski OF/12&clientId=5&status=SENT&createdById=7&offerDateFrom=2026-01-01&amountFrom=1000}.
     * {@code q} - wyszukiwanie po numerze, opisie i nazwie klienta, daty {@code yyyy-MM-dd} i kwoty włącznie.
     */
    @GetMapping
    @PreAuthorize("hasAuthority('OFFER_READ')")
    public PageResponse<OfferResponseDTO> getOffers(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) Integer clientId,
            @RequestParam(required = false) OfferStatus status,
            @RequestParam(required = false) Integer createdById,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate offerDateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate offerDateTo,
            @RequestParam(required = false) BigDecimal amountFrom,
            @RequestParam(required = false) BigDecimal amountTo,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        Pageable pageable = PageRequests.of(page, size, sort, OfferService.DEFAULT_SORT, OfferService.SORTABLE_FIELDS);
        return offerService.filterOffers(q, clientId, status, createdById, offerDateFrom, offerDateTo,
                amountFrom, amountTo, pageable);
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

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('OFFER_UPDATE')")
    public OfferResponseDTO updateOfferStatus(
            @PathVariable Integer id,
            @Valid @RequestBody OfferStatusRequestDTO request
    ) {
        return offerService.updateOfferStatus(id, request);
    }

    // Nie ma jeszcze uprawnienia OFFER_DELETE, więc na razie usuwać może tylko właściciel
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<Void> deleteOffer(@PathVariable Integer id) {
        offerService.deleteOffer(id);
        return ResponseEntity.noContent().build();
    }
}
