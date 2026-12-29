package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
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
import pl.gg.crm.dto.project.ProjectCreateRequestDTO;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.service.ContractService;
import pl.gg.crm.service.ProjectService;

import java.net.URI;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;
    private final ProjectService projectService;

    @GetMapping
    @PreAuthorize("hasAuthority('CONTRACT_READ')")
    public PageResponse<ContractResponseDTO> getContracts(
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        return contractService.getContracts(
                PageRequests.of(page, size, sort, ContractService.DEFAULT_SORT, ContractService.SORTABLE_FIELDS));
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

    /** Projekt z podpisanej umowy (WF12). Jedyny sposób utworzenia projektu. */
    @PostMapping("/{id}/project")
    @PreAuthorize("hasAuthority('PROJECT_CREATE')")
    public ResponseEntity<ProjectResponseDTO> createProject(
            @PathVariable Integer id,
            @Valid @RequestBody ProjectCreateRequestDTO request
    ) {
        ProjectResponseDTO created = projectService.createFromContract(id, request);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/projects/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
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
