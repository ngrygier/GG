package pl.gg.crm.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.service.ContractService;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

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
}
