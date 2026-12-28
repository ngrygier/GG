package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.dto.project.ProjectStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Project;
import pl.gg.crm.enums.ProjectStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.ProjectRepository;
import pl.gg.crm.repository.specification.ProjectSpecifications;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Project module (SWS WF10, WF13, WF15, WF16, WF17, WF18).
 * TODO: create (needs a project_id sequence), delete (WF14), employee assignments (WF19).
 * Create and delete must keep the client's activity date up to date - see {@link ClientActivityService}.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ProjectService {

    public static final Sort DEFAULT_SORT = Sort.by("id");
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "projectName", "status", "startDate", "endDate");

    private final ProjectRepository projectRepository;
    private final ClientRepository clientRepository;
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
        if (clientChanged) {
            // lock before the project changes - see ClientActivityService
            clientActivityService.lockClients(previousClientId, client.getId());
        }

        project.setClient(client);
        project.setProjectName(dto.projectName().trim());
        project.setDescription(trimToNull(dto.description()));
        project.setStatus(dto.status());
        project.setStartDate(dto.startDate());
        project.setEndDate(dto.endDate());
        project.setInstallationStreet(dto.installationStreet().trim());
        project.setInstallationBuildingNumber(dto.installationBuildingNumber().trim());
        project.setInstallationApartmentNumber(trimToNull(dto.installationApartmentNumber()));
        project.setInstallationPostalCode(dto.installationPostalCode().trim());
        project.setInstallationCity(dto.installationCity().trim());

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
