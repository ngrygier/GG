package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
import pl.gg.crm.enums.OfferStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.ContractRepository;
import pl.gg.crm.repository.OfferRepository;
import pl.gg.crm.repository.ProjectRepository;

import java.time.LocalDate;
import java.util.Set;

/** Moduł umów (WF27, WF28, WF29, WF31). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContractService {

    /** Najnowsze pierwsze. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");
    public static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "contractNumber", "signedDate", "contractValue", "status");

    private final ContractRepository contractRepository;
    private final ClientRepository clientRepository;
    private final ProjectRepository projectRepository;
    private final OfferRepository offerRepository;

    public PageResponse<ContractResponseDTO> getContracts(Pageable pageable) {
        return PageResponse.from(contractRepository.findAll(pageable), ContractService::toDTO);
    }

    public ContractResponseDTO getContractById(Integer id) {
        return toDTO(findContractOrThrow(id));
    }

    @Transactional
    public ContractResponseDTO createContract(ContractRequestDTO dto) {
        Contract contract = new Contract();
        apply(contract, dto);
        return toDTO(contractRepository.save(contract));
    }

    /** Szkic umowy z klientem i kwotą zaakceptowanej oferty. Z jednej oferty powstaje najwyżej jedna umowa. */
    @Transactional
    public ContractResponseDTO createContractFromOffer(Integer offerId, ContractFromOfferRequestDTO dto) {
        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new ResourceNotFoundException("Offer", offerId));
        if (!OfferStatus.ACCEPTED.name().equals(offer.getStatus())) {
            throw new BusinessRuleViolationException("Contract can be created only from an accepted offer");
        }
        if (contractRepository.existsByOffer_Id(offerId)) {
            throw new BusinessRuleViolationException("Offer already has a contract");
        }

        Contract contract = new Contract();
        applyNumber(contract, dto.contractNumber());
        contract.setClient(offer.getClient());
        contract.setOffer(offer);
        contract.setContractValue(offer.getTotalAmount());
        contract.setStatus(ContractStatus.DRAFT);
        return toDTO(contractRepository.save(contract));
    }

    @Transactional
    public ContractResponseDTO updateContract(Integer id, ContractRequestDTO dto) {
        Contract contract = findContractForUpdate(id);
        apply(contract, dto);
        return toDTO(contractRepository.save(contract));
    }

    /** Zmienia tylko status i datę podpisania. Przy SIGNED bez daty zostaje dotychczasowa. */
    @Transactional
    public ContractResponseDTO updateContractStatus(Integer id, ContractStatusRequestDTO dto) {
        Contract contract = findContractForUpdate(id);
        LocalDate signedDate = dto.signedDate();
        if (signedDate == null && dto.status() == ContractStatus.SIGNED) {
            signedDate = contract.getSignedDate();
        }
        applyStatus(contract, dto.status(), signedDate);
        return toDTO(contractRepository.save(contract));
    }

    /** Podpisana umowa jest dokumentem do przechowywania, więc nie można jej usunąć (WF29). */
    @Transactional
    public void deleteContract(Integer id) {
        Contract contract = findContractForUpdate(id);
        if (contract.getStatus() == ContractStatus.SIGNED) {
            throw new BusinessRuleViolationException("Signed contract cannot be deleted");
        }
        contractRepository.delete(contract);
    }

    private Contract findContractOrThrow(Integer id) {
        return contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }

    private Contract findContractForUpdate(Integer id) {
        return contractRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }

    // Równoczesne zapisy tego samego numeru, projektu lub oferty zatrzyma unique w bazie (409)
    private void applyNumber(Contract contract, String number) {
        String contractNumber = number.trim();
        if (!contractNumber.equals(contract.getContractNumber())
                && contractRepository.existsByContractNumber(contractNumber)) {
            throw new BusinessRuleViolationException("Contract with this number already exists");
        }
        contract.setContractNumber(contractNumber);
    }

    private void apply(Contract contract, ContractRequestDTO dto) {
        if (contract.getOffer() != null && !contract.getClient().getId().equals(dto.clientId())) {
            throw new InvalidRequestException("Client of a contract created from an offer cannot be changed");
        }
        applyNumber(contract, dto.contractNumber());

        Client client = clientRepository.findById(dto.clientId())
                .orElseThrow(() -> new ResourceNotFoundException("Client", dto.clientId()));
        Project project = findProject(contract, dto);
        applyStatus(contract, dto.status(), dto.signedDate());

        contract.setClient(client);
        contract.setProject(project);
        contract.setContractValue(dto.contractValue());
    }

    /** Projektu umowy nie można zmienić ani odpiąć, a podpiąć można go tylko do podpisanej umowy. */
    private Project findProject(Contract contract, ContractRequestDTO dto) {
        boolean sameProject = contract.getProject() != null && contract.getProject().getId().equals(dto.projectId());
        if (contract.getProject() != null && !sameProject) {
            throw new BusinessRuleViolationException("Project of a contract cannot be changed");
        }
        if (dto.projectId() == null) {
            return null;
        }
        Project project = projectRepository.findById(dto.projectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project", dto.projectId()));
        if (!project.getClient().getId().equals(dto.clientId())) {
            throw new InvalidRequestException("Project belongs to another client");
        }
        if (!sameProject && dto.status() != ContractStatus.SIGNED) {
            throw new BusinessRuleViolationException("Project can be linked only to a signed contract");
        }
        if (!sameProject && contractRepository.existsByProject_Id(dto.projectId())) {
            throw new BusinessRuleViolationException("Project already has a contract");
        }
        return project;
    }

    /** Data podpisania jest ustawiona dokładnie wtedy, gdy umowa jest podpisana. */
    private static void applyStatus(Contract contract, ContractStatus status, LocalDate signedDate) {
        if (contract.getProject() != null && contract.getStatus() == ContractStatus.SIGNED
                && status != ContractStatus.SIGNED) {
            throw new BusinessRuleViolationException("Contract with a project must stay signed");
        }
        if (status == ContractStatus.SIGNED && signedDate == null) {
            throw new InvalidRequestException("signedDate is required for a signed contract");
        }
        if (status != ContractStatus.SIGNED && signedDate != null) {
            throw new InvalidRequestException("signedDate is allowed only for a signed contract");
        }
        contract.setStatus(status);
        contract.setSignedDate(signedDate);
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
