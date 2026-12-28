package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.entity.Offer;
import pl.gg.crm.entity.Project;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ContractRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContractServiceTest {

    @Mock
    private ContractRepository contractRepository;

    @InjectMocks
    private ContractService contractService;

    @Test
    void returnsDraftWithoutOfferProjectAndSignedDate() {
        Pageable pageable = PageRequest.of(0, 10, ContractService.DEFAULT_SORT);
        when(contractRepository.findAll(pageable)).thenReturn(new PageImpl<>(List.of(draft()), pageable, 1));

        PageResponse<ContractResponseDTO> result = contractService.getContracts(pageable);

        assertThat(result.content()).containsExactly(new ContractResponseDTO(1, 5, null, null, "UM/1", null,
                new BigDecimal("1000.00"), ContractStatus.DRAFT));
    }

    @Test
    void returnsSignedContractWithOfferAndProject() {
        Contract contract = draft();
        Offer offer = new Offer();
        offer.setId(3);
        Project project = new Project();
        project.setId(8);
        contract.setOffer(offer);
        contract.setProject(project);
        contract.setSignedDate(LocalDate.of(2026, 12, 1));
        contract.setStatus(ContractStatus.SIGNED);
        when(contractRepository.findById(1)).thenReturn(Optional.of(contract));

        assertThat(contractService.getContractById(1)).isEqualTo(new ContractResponseDTO(1, 5, 3, 8, "UM/1",
                LocalDate.of(2026, 12, 1), new BigDecimal("1000.00"), ContractStatus.SIGNED));
    }

    @Test
    void throwsWhenContractDoesNotExist() {
        when(contractRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.getContractById(99))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private static Contract draft() {
        Client client = new Client();
        client.setId(5);
        Contract contract = new Contract();
        contract.setId(1);
        contract.setClient(client);
        contract.setContractNumber("UM/1");
        contract.setContractValue(new BigDecimal("1000.00"));
        contract.setStatus(ContractStatus.DRAFT);
        return contract;
    }
}
