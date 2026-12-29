package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
import pl.gg.crm.dto.contract.ContractFromOfferRequestDTO;
import pl.gg.crm.dto.contract.ContractRequestDTO;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.dto.contract.ContractStatusRequestDTO;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.service.ContractService;

import java.net.URI;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    /**
     * Lista z opcjonalnymi filtrami łączonymi AND (WF30), np.
     * {@code ?q=kowalski UM/12&clientId=5&status=SIGNED&signedDateFrom=2026-01-01&signedDateTo=2026-06-30}.
     * {@code q} - wyszukiwanie po numerze umowy i nazwie klienta, daty {@code yyyy-MM-dd} włącznie.
     */
    @GetMapping
    @PreAuthorize("hasAuthority('CONTRACT_READ')")
    public PageResponse<ContractResponseDTO> getContracts(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) Integer clientId,
            @RequestParam(required = false) ContractStatus status,
            @RequestParam(required = false) Integer offerId,
            @RequestParam(required = false) Integer projectId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate signedDateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate signedDateTo,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        Pageable pageable = PageRequests.of(page, size, sort, ContractService.DEFAULT_SORT, ContractService.SORTABLE_FIELDS);
        return contractService.filterContracts(q, clientId, status, offerId, projectId, signedDateFrom, signedDateTo,
                pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('CONTRACT_READ')")
    public ContractResponseDTO getContract(@PathVariable Integer id) {
        return contractService.getContractById(id);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('CONTRACT_CREATE')")
    public ResponseEntity<ContractResponseDTO> createContract(@Valid @RequestBody ContractRequestDTO request) {
        return created(contractService.createContract(request));
    }

    /** Przycisk "Utwórz umowę" przy zaakceptowanej ofercie. */
    @PostMapping("/from-offer/{offerId}")
    @PreAuthorize("hasAuthority('CONTRACT_CREATE')")
    public ResponseEntity<ContractResponseDTO> createContractFromOffer(
            @PathVariable Integer offerId,
            @Valid @RequestBody ContractFromOfferRequestDTO request
    ) {
        return created(contractService.createContractFromOffer(offerId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('CONTRACT_UPDATE')")
    public ContractResponseDTO updateContract(@PathVariable Integer id, @Valid @RequestBody ContractRequestDTO request) {
        return contractService.updateContract(id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('CONTRACT_UPDATE')")
    public ContractResponseDTO updateContractStatus(
            @PathVariable Integer id,
            @Valid @RequestBody ContractStatusRequestDTO request
    ) {
        return contractService.updateContractStatus(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('CONTRACT_DELETE')")
    public ResponseEntity<Void> deleteContract(@PathVariable Integer id) {
        contractService.deleteContract(id);
        return ResponseEntity.noContent().build();
    }

    private static ResponseEntity<ContractResponseDTO> created(ContractResponseDTO contract) {
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/contracts/{id}")
                .buildAndExpand(contract.id())
                .toUri();
        return ResponseEntity.created(location).body(contract);
    }
}
