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
import pl.gg.crm.dto.contract.ContractFromOfferRequestDTO;
import pl.gg.crm.dto.contract.ContractRequestDTO;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.dto.contract.ContractStatusRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.entity.Offer;
import pl.gg.crm.entity.Project;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.ContractRepository;
import pl.gg.crm.repository.OfferRepository;
import pl.gg.crm.repository.ProjectRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContractServiceTest {

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private OfferRepository offerRepository;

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

    // ---------- Create, update ----------

    @Test
    void createsContractWithProjectOfTheSameClient() {
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(projectRepository.findById(8)).thenReturn(Optional.of(project(8, 5)));
        when(contractRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        ContractResponseDTO result = contractService.createContract(
                request(" UM/2 ", 8, LocalDate.of(2026, 12, 1), ContractStatus.SIGNED));

        assertThat(result).isEqualTo(new ContractResponseDTO(null, 5, null, 8, "UM/2", LocalDate.of(2026, 12, 1),
                new BigDecimal("2000.00"), ContractStatus.SIGNED));
    }

    @Test
    void updateKeepsOfferAndAllowsTheSameNumberAndProject() {
        Contract contract = draft();
        Offer offer = new Offer();
        offer.setId(3);
        contract.setOffer(offer);
        contract.setProject(project(8, 5));
        when(contractRepository.findByIdForUpdate(1)).thenReturn(Optional.of(contract));
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(projectRepository.findById(8)).thenReturn(Optional.of(project(8, 5)));
        when(contractRepository.save(contract)).thenReturn(contract);

        ContractResponseDTO result = contractService.updateContract(1,
                request("UM/1", 8, LocalDate.of(2026, 12, 1), ContractStatus.SIGNED));

        assertThat(result).isEqualTo(new ContractResponseDTO(1, 5, 3, 8, "UM/1", LocalDate.of(2026, 12, 1),
                new BigDecimal("2000.00"), ContractStatus.SIGNED));
        verify(contractRepository, never()).existsByContractNumber(any());
        verify(contractRepository, never()).existsByProject_Id(any());
    }

    @Test
    void rejectsDuplicateNumber() {
        when(contractRepository.existsByContractNumber("UM/2")).thenReturn(true);

        assertThatThrownBy(() -> contractService.createContract(request("UM/2", null, null, ContractStatus.DRAFT)))
                .isInstanceOf(BusinessRuleViolationException.class);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void rejectsMissingClient() {
        when(clientRepository.findById(5)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.createContract(request("UM/2", null, null, ContractStatus.DRAFT)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rejectsProjectOfAnotherClientOrWithContract() {
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(projectRepository.findById(8)).thenReturn(Optional.of(project(8, 6)));
        when(projectRepository.findById(9)).thenReturn(Optional.of(project(9, 5)));
        when(contractRepository.existsByProject_Id(9)).thenReturn(true);

        assertThatThrownBy(() -> contractService.createContract(request("UM/2", 8, null, ContractStatus.DRAFT)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> contractService.createContract(
                request("UM/2", 9, LocalDate.of(2026, 12, 1), ContractStatus.SIGNED)))
                .isInstanceOf(BusinessRuleViolationException.class).hasMessage("Project already has a contract");
        verify(contractRepository, never()).save(any());
    }

    @Test
    void rejectsLinkingProjectToUnsignedContract() {
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(projectRepository.findById(8)).thenReturn(Optional.of(project(8, 5)));

        assertThatThrownBy(() -> contractService.createContract(request("UM/2", 8, null, ContractStatus.SENT)))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Project can be linked only to a signed contract");
        verify(contractRepository, never()).save(any());
    }

    @Test
    void contractWithProjectKeepsProjectAndStaysSigned() {
        LocalDate signedDate = LocalDate.of(2026, 12, 1);
        Contract contract = draft();
        contract.setProject(project(8, 5));
        contract.setStatus(ContractStatus.SIGNED);
        contract.setSignedDate(signedDate);
        when(contractRepository.findByIdForUpdate(1)).thenReturn(Optional.of(contract));
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(projectRepository.findById(8)).thenReturn(Optional.of(project(8, 5)));

        for (Integer otherProject : new Integer[]{null, 9}) {
            assertThatThrownBy(() -> contractService.updateContract(1,
                    request("UM/1", otherProject, signedDate, ContractStatus.SIGNED)))
                    .isInstanceOf(BusinessRuleViolationException.class)
                    .hasMessage("Project of a contract cannot be changed");
        }
        assertThatThrownBy(() -> contractService.updateContract(1, request("UM/1", 8, null, ContractStatus.SENT)))
                .hasMessage("Contract with a project must stay signed");
        assertThatThrownBy(() -> changeStatus(ContractStatus.SENT, null))
                .hasMessage("Contract with a project must stay signed");
        verify(contractRepository, never()).save(any());
    }

    @Test
    void signedDateMustMatchStatus() {
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));

        assertThatThrownBy(() -> contractService.createContract(request("UM/2", null, null, ContractStatus.SIGNED)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> contractService.createContract(
                request("UM/2", null, LocalDate.of(2026, 12, 1), ContractStatus.SENT)))
                .isInstanceOf(InvalidRequestException.class);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void rejectsChangingClientOfContractFromOffer() {
        Contract contract = draft();
        contract.setClient(client(6));
        contract.setOffer(new Offer());
        when(contractRepository.findByIdForUpdate(1)).thenReturn(Optional.of(contract));

        assertThatThrownBy(() -> contractService.updateContract(1, request("UM/1", null, null, ContractStatus.DRAFT)))
                .isInstanceOf(InvalidRequestException.class);
        verify(contractRepository, never()).save(any());
    }

    // ---------- From offer ----------

    @Test
    void createsDraftWithClientAndAmountFromAcceptedOffer() {
        when(offerRepository.findById(3)).thenReturn(Optional.of(offer("ACCEPTED")));
        when(contractRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        ContractResponseDTO result = contractService.createContractFromOffer(3, new ContractFromOfferRequestDTO(" UM/2 "));

        assertThat(result).isEqualTo(new ContractResponseDTO(null, 5, 3, null, "UM/2", null,
                new BigDecimal("1500.00"), ContractStatus.DRAFT));
    }

    @Test
    void rejectsOfferThatIsNotAcceptedOrDoesNotExist() {
        when(offerRepository.findById(3)).thenReturn(Optional.of(offer("SENT")));
        when(offerRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.createContractFromOffer(3, new ContractFromOfferRequestDTO("UM/2")))
                .isInstanceOf(BusinessRuleViolationException.class);
        assertThatThrownBy(() -> contractService.createContractFromOffer(99, new ContractFromOfferRequestDTO("UM/2")))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void rejectsSecondContractFromTheSameOfferAndDuplicateNumber() {
        when(offerRepository.findById(3)).thenReturn(Optional.of(offer("ACCEPTED")));
        when(contractRepository.existsByOffer_Id(3)).thenReturn(true, false);
        when(contractRepository.existsByContractNumber("UM/2")).thenReturn(true);

        assertThatThrownBy(() -> contractService.createContractFromOffer(3, new ContractFromOfferRequestDTO("UM/2")))
                .isInstanceOf(BusinessRuleViolationException.class).hasMessage("Offer already has a contract");
        assertThatThrownBy(() -> contractService.createContractFromOffer(3, new ContractFromOfferRequestDTO("UM/2")))
                .isInstanceOf(BusinessRuleViolationException.class).hasMessage("Contract with this number already exists");
        verify(contractRepository, never()).save(any());
    }

    // ---------- Status ----------

    @Test
    void signsContractKeepsDateAndClearsItWhenReverted() {
        Contract contract = draft();
        when(contractRepository.findByIdForUpdate(1)).thenReturn(Optional.of(contract));
        when(contractRepository.save(contract)).thenReturn(contract);
        LocalDate signedDate = LocalDate.of(2026, 12, 1);

        assertThatThrownBy(() -> changeStatus(ContractStatus.SIGNED, null)).isInstanceOf(InvalidRequestException.class);
        assertThat(changeStatus(ContractStatus.SIGNED, signedDate).signedDate()).isEqualTo(signedDate);
        assertThat(changeStatus(ContractStatus.SIGNED, null).signedDate()).isEqualTo(signedDate);

        ContractResponseDTO reverted = changeStatus(ContractStatus.SENT, null);
        assertThat(reverted.status()).isEqualTo(ContractStatus.SENT);
        assertThat(reverted.signedDate()).isNull();
    }

    // ---------- Delete ----------

    @Test
    void deletesOnlyUnsignedContract() {
        Contract contract = draft();
        when(contractRepository.findByIdForUpdate(1)).thenReturn(Optional.of(contract));

        contract.setStatus(ContractStatus.SIGNED);
        assertThatThrownBy(() -> contractService.deleteContract(1)).isInstanceOf(BusinessRuleViolationException.class);
        verify(contractRepository, never()).delete(any());

        contract.setStatus(ContractStatus.SENT);
        contractService.deleteContract(1);
        verify(contractRepository).delete(contract);
    }

    // ---------- Helpers ----------

    private ContractResponseDTO changeStatus(ContractStatus status, LocalDate signedDate) {
        return contractService.updateContractStatus(1, new ContractStatusRequestDTO(status, signedDate));
    }

    private static ContractRequestDTO request(String number, Integer projectId, LocalDate signedDate,
                                              ContractStatus status) {
        return new ContractRequestDTO(5, projectId, number, signedDate, new BigDecimal("2000.00"), status);
    }

    private static Offer offer(String status) {
        Offer offer = new Offer();
        offer.setId(3);
        offer.setClient(client(5));
        offer.setTotalAmount(new BigDecimal("1500.00"));
        offer.setStatus(status);
        return offer;
    }

    private static Client client(Integer id) {
        Client client = new Client();
        client.setId(id);
        return client;
    }

    private static Project project(Integer id, Integer clientId) {
        Project project = new Project();
        project.setId(id);
        project.setClient(client(clientId));
        return project;
    }

    private static Contract draft() {
        Contract contract = new Contract();
        contract.setId(1);
        contract.setClient(client(5));
        contract.setContractNumber("UM/1");
        contract.setContractValue(new BigDecimal("1000.00"));
        contract.setStatus(ContractStatus.DRAFT);
        return contract;
    }
}
