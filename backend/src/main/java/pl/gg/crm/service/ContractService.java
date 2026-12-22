package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ContractRepository;

import java.util.Set;

/** Moduł umów: lista i szczegóły (WF27). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContractService {

    /** Najnowsze pierwsze. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");
    public static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "contractNumber", "signedDate", "contractValue", "status");

    private final ContractRepository contractRepository;

    public PageResponse<ContractResponseDTO> getContracts(Pageable pageable) {
        return PageResponse.from(contractRepository.findAll(pageable), ContractService::toDTO);
    }

    public ContractResponseDTO getContractById(Integer id) {
        return contractRepository.findById(id)
                .map(ContractService::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }

    private static ContractResponseDTO toDTO(Contract contract) {
        return new ContractResponseDTO(
                contract.getId(),
                contract.getClient().getId(),
                contract.getOffer() != null ? contract.getOffer().getId() : null,
                contract.getProject() != null ? contract.getProject().getId() : null,
                contract.getContractNumber(),
                contract.getSignedDate(),
                contract.getContractValue(),
                contract.getStatus()
        );
    }
}
