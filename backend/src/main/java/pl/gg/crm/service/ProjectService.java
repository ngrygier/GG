package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectCreateRequestDTO;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.dto.project.ProjectStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.entity.Project;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.enums.ProjectStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.ContractRepository;
import pl.gg.crm.repository.ProjectRepository;
import pl.gg.crm.repository.specification.ProjectSpecifications;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Project module (SWS WF10, WF13, WF15, WF16, WF17, WF18).
 * TODO: delete (WF14), employee assignments (WF19).
 * Delete must keep the client's activity date up to date - see {@link ClientActivityService}.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ProjectService {

    public static final Sort DEFAULT_SORT = Sort.by("id");
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "projectName", "status", "startDate", "endDate");

    private final ProjectRepository projectRepository;
    private final ClientRepository clientRepository;
    private final ContractRepository contractRepository;
    private final ClientActivityService clientActivityService;

    /** Lista z opcjonalnymi filtrami łączonymi AND (WF15); puste parametry są pomijane. */
    @Transactional(readOnly = true)
    public PageResponse<ProjectResponseDTO> filterProjects(String q,
                                                           Integer clientId,
                                                           ProjectStatus status,
                                                           String city,
                                                           LocalDate endDateFrom,
                                                           LocalDate endDateTo,
                                                           Pageable pageable) {
        if (endDateFrom != null && endDateTo != null && endDateFrom.isAfter(endDateTo)) {
            throw new InvalidRequestException("endDateFrom must not be after endDateTo");
        }

        List<Specification<Project>> specs = new ArrayList<>();
        if (hasText(q)) {
            specs.add(ProjectSpecifications.matchesQuery(q));
        }
        if (clientId != null) {
            specs.add(ProjectSpecifications.hasClient(clientId));
        }
        if (status != null) {
            specs.add(ProjectSpecifications.hasStatus(status));
        }
        if (hasText(city)) {
            specs.add(ProjectSpecifications.cityContains(city));
        }
        if (endDateFrom != null) {
            specs.add(ProjectSpecifications.endDateFrom(endDateFrom));
        }
        if (endDateTo != null) {
            specs.add(ProjectSpecifications.endDateTo(endDateTo));
        }

        return PageResponse.from(projectRepository.findAll(Specification.allOf(specs), pageable), this::toDTO);
    }

    @Transactional(readOnly = true)
    public ProjectResponseDTO getProjectById(Integer id) {
        return toDTO(findProjectOrThrow(id));
    }

    /** Projekt powstaje tylko z podpisanej umowy (WF12), najwyżej jeden z każdej. Klient i oferta pochodzą z umowy. */
    public ProjectResponseDTO createFromContract(Integer contractId, ProjectCreateRequestDTO dto) {
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new ResourceNotFoundException("Contract", contractId));
        if (contract.getStatus() != ContractStatus.SIGNED) {
            throw new BusinessRuleViolationException("Project can be created only from a signed contract");
        }
        if (contract.getProject() != null) {
            throw new BusinessRuleViolationException("Contract already has a project");
        }
        ensureValidDates(dto.startDate(), dto.endDate());
        Integer clientId = contract.getClient().getId();
        clientActivityService.lockClients(clientId);

        Project project = new Project();
        project.setClient(contract.getClient());
        project.setOffer(contract.getOffer());
        project.setStatus(ProjectStatus.PENDING);
        applyDetails(project, dto.projectName(), dto.description(), dto.startDate(), dto.endDate(),
                dto.installationStreet(), dto.installationBuildingNumber(), dto.installationApartmentNumber(),
                dto.installationPostalCode(), dto.installationCity());
        contract.setProject(projectRepository.save(project));
        clientActivityService.projectAssigned(clientId);
        return toDTO(project);
    }

    public ProjectResponseDTO updateProject(Integer id, ProjectUpdateRequestDTO dto) {
        Project project = findProjectOrThrow(id);
        ensureValidDates(dto.startDate(), dto.endDate());

        Client client = clientRepository.findById(dto.clientId())
                .orElseThrow(() -> new ResourceNotFoundException("Client", dto.clientId()));

        Integer previousClientId = project.getClient().getId();
        boolean clientChanged = !client.getId().equals(previousClientId);
        if (clientChanged && !Boolean.TRUE.equals(client.getIsActive())) {
            throw new BusinessRuleViolationException("Client is set as inactive");
        }
        if (clientChanged && contractRepository.existsByProject_Id(id)) {
            throw new BusinessRuleViolationException("Client of a project with a contract cannot be changed");
        }
        if (clientChanged) {
            // lock before the project changes - see ClientActivityService
            clientActivityService.lockClients(previousClientId, client.getId());
        }

        project.setClient(client);
        project.setStatus(dto.status());
        applyDetails(project, dto.projectName(), dto.description(), dto.startDate(), dto.endDate(),
                dto.installationStreet(), dto.installationBuildingNumber(), dto.installationApartmentNumber(),
                dto.installationPostalCode(), dto.installationCity());

        if (clientChanged) {
            clientActivityService.projectMoved(previousClientId, client.getId());
        }
        return toDTO(project);
    }

    public ProjectResponseDTO updateStatus(Integer id, ProjectStatusRequestDTO dto) {
        Project project = findProjectOrThrow(id);

        project.setStatus(dto.status());
        if (dto.endDate() != null) {
            ensureValidDates(project.getStartDate(), dto.endDate());
            project.setEndDate(dto.endDate());
        }

        return toDTO(project);
    }

    /** Wspólne dla tworzenia i edycji; adres i nazwa bez zbędnych spacji, puste pola opcjonalne jako null. */
    private static void applyDetails(Project project, String name, String description,
                                     LocalDate startDate, LocalDate endDate, String street, String buildingNumber,
                                     String apartmentNumber, String postalCode, String city) {
        project.setProjectName(name.trim());
        project.setDescription(trimToNull(description));
        project.setStartDate(startDate);
        project.setEndDate(endDate);
        project.setInstallationStreet(street.trim());
        project.setInstallationBuildingNumber(buildingNumber.trim());
        project.setInstallationApartmentNumber(trimToNull(apartmentNumber));
        project.setInstallationPostalCode(postalCode.trim());
        project.setInstallationCity(city.trim());
    }

    private Project findProjectOrThrow(Integer id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    private static void ensureValidDates(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
            throw new InvalidRequestException("End date cannot be before start date");
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ProjectResponseDTO toDTO(Project project) {
        return new ProjectResponseDTO(
                project.getId(),
                project.getClient().getId(),
                project.getOffer() != null ? project.getOffer().getId() : null,
                project.getProjectName(),
                project.getDescription(),
                project.getStatus(),
                project.getStartDate(),
                project.getEndDate(),
                project.getInstallationStreet(),
                project.getInstallationBuildingNumber(),
                project.getInstallationApartmentNumber(),
                project.getInstallationPostalCode(),
                project.getInstallationCity()
        );
    }
}
