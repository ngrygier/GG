package pl.gg.crm.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private ClientActivityService clientActivityService;

    private ProjectService projectService;

    @BeforeEach
    void setUp() {
        projectService = new ProjectService(projectRepository, clientRepository, clientActivityService);
    }

    // ---------- List ----------

    @Test
    @SuppressWarnings("unchecked")
    void returnsPageOfFilteredProjects() {
        Pageable pageable = PageRequest.of(1, 2, ProjectService.DEFAULT_SORT);
        when(projectRepository.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(project(3), project(4)), pageable, 5));

        PageResponse<ProjectResponseDTO> result = projectService.filterProjects("kowalski blat", 5,
                ProjectStatus.IN_PRODUCTION, "krak", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 30), pageable);

        assertThat(result.content()).extracting(ProjectResponseDTO::id).containsExactly(3, 4);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.totalElements()).isEqualTo(5);
        assertThat(result.hasNext()).isTrue();
    }

    @Test
    @SuppressWarnings("unchecked")
    void returnsAllProjectsWhenNoFiltersGiven() {
        Pageable pageable = PageRequest.of(0, 10, ProjectService.DEFAULT_SORT);
        when(projectRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(Page.empty(pageable));

        PageResponse<ProjectResponseDTO> result = projectService.filterProjects(" ", null, null, null, null, null,
                pageable);

        assertThat(result.content()).isEmpty();
        assertThat(result.totalElements()).isZero();
    }

    @Test
    @SuppressWarnings("unchecked")
    void acceptsSameDayEndDateRange() {
        Pageable pageable = PageRequest.of(0, 10);
        LocalDate day = LocalDate.of(2026, 3, 1);
        when(projectRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(Page.empty(pageable));

        assertThat(projectService.filterProjects(null, null, null, null, day, day, pageable).content()).isEmpty();
    }

    @Test
    void rejectsEndDateFromAfterEndDateTo() {
        assertThatThrownBy(() -> projectService.filterProjects(null, null, null, null,
                LocalDate.of(2026, 6, 1), LocalDate.of(2026, 1, 1), PageRequest.of(0, 10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("endDateFrom must not be after endDateTo");
        verifyNoInteractions(projectRepository);
    }

    // ---------- Get ----------

    @Test
    void returnsProjectDetails() {
        when(projectRepository.findById(3)).thenReturn(Optional.of(project(3)));

        ProjectResponseDTO result = projectService.getProjectById(3);

        assertThat(result.id()).isEqualTo(3);
        assertThat(result.clientId()).isEqualTo(5);
        assertThat(result.offerId()).isNull();
        assertThat(result.projectName()).isEqualTo("Nagrobek");
    }

    @Test
    void throwsWhenProjectDoesNotExist() {
        when(projectRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectService.getProjectById(99))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Project with id 99 not found");
    }

    // ---------- Update ----------

    @Test
    void updatesProjectAndTrimsText() {
        Project project = project(3);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(clientRepository.findById(8)).thenReturn(Optional.of(client(8)));

        ProjectResponseDTO result = projectService.updateProject(3, updateRequest(8,
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 2, 1)));

        assertThat(result.clientId()).isEqualTo(8);
        assertThat(result.projectName()).isEqualTo("Blat kuchenny");
        assertThat(result.installationApartmentNumber()).isNull();
        assertThat(project.getStatus()).isEqualTo(ProjectStatus.IN_PRODUCTION);
    }

    @Test
    void movingProjectToAnotherClientUpdatesActivityDatesOfBothClients() {
        Project project = project(3);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(clientRepository.findById(8)).thenReturn(Optional.of(client(8)));

        projectService.updateProject(3, updateRequest(8, null, null));

        // blokada klientów przed zmianą projektu, aktualizacja dat po niej
        InOrder order = inOrder(clientActivityService);
        order.verify(clientActivityService).lockClients(5, 8);
        order.verify(clientActivityService).projectMoved(5, 8);
        assertThat(project.getClient().getId()).isEqualTo(8);
    }

    @Test
    void editingProjectWithoutChangingClientKeepsActivityDates() {
        Project project = project(3);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(clientRepository.findById(5)).thenReturn(Optional.of(project.getClient()));

        projectService.updateProject(3, updateRequest(5, null, null));

        verifyNoInteractions(clientActivityService);
    }

    @Test
    void rejectsUpdateWithUnknownClient() {
        when(projectRepository.findById(3)).thenReturn(Optional.of(project(3)));
        when(clientRepository.findById(8)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectService.updateProject(3, updateRequest(8, null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client with id 8 not found");
    }

    @Test
    void rejectsMovingProjectToInactiveClient() {
        Client inactive = client(8);
        inactive.setIsActive(false);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project(3)));
        when(clientRepository.findById(8)).thenReturn(Optional.of(inactive));

        assertThatThrownBy(() -> projectService.updateProject(3, updateRequest(8, null, null)))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Client is set as inactive");
        verifyNoInteractions(clientActivityService);
    }

    @Test
    void allowsEditingProjectOfAlreadyAssignedInactiveClient() {
        Project project = project(3);
        project.getClient().setIsActive(false);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(clientRepository.findById(5)).thenReturn(Optional.of(project.getClient()));

        ProjectResponseDTO result = projectService.updateProject(3, updateRequest(5, null, null));

        assertThat(result.clientId()).isEqualTo(5);
    }

    @Test
    void storesBlankDescriptionAsNull() {
        Project project = project(3);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(clientRepository.findById(5)).thenReturn(Optional.of(project.getClient()));

        projectService.updateProject(3, new ProjectUpdateRequestDTO(5, "Nagrobek", "   ", ProjectStatus.PENDING,
                null, null, "Lipowa", "2", null, "00-002", "Kraków"));

        assertThat(project.getDescription()).isNull();
    }

    @Test
    void rejectsUpdateWithEndDateBeforeStartDate() {
        when(projectRepository.findById(3)).thenReturn(Optional.of(project(3)));

        assertThatThrownBy(() -> projectService.updateProject(3, updateRequest(8,
                LocalDate.of(2026, 2, 1), LocalDate.of(2026, 1, 1))))
                .isInstanceOf(InvalidRequestException.class);
    }

    // ---------- Status ----------

    @Test
    void updatesStatusAndDeadline() {
        Project project = project(3);
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));

        ProjectResponseDTO result = projectService.updateStatus(3,
                new ProjectStatusRequestDTO(ProjectStatus.COMPLETED, LocalDate.of(2026, 3, 1)));

        assertThat(result.status()).isEqualTo(ProjectStatus.COMPLETED);
        assertThat(result.endDate()).isEqualTo(LocalDate.of(2026, 3, 1));
    }

    @Test
    void keepsDeadlineWhenOnlyStatusChanges() {
        Project project = project(3);
        project.setEndDate(LocalDate.of(2026, 6, 1));
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));

        ProjectResponseDTO result = projectService.updateStatus(3,
                new ProjectStatusRequestDTO(ProjectStatus.COMPLETED, null));

        assertThat(result.status()).isEqualTo(ProjectStatus.COMPLETED);
        assertThat(result.endDate()).isEqualTo(LocalDate.of(2026, 6, 1));
    }

    @Test
    void rejectsDeadlineBeforeStartDate() {
        Project project = project(3);
        project.setStartDate(LocalDate.of(2026, 5, 1));
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));

        assertThatThrownBy(() -> projectService.updateStatus(3,
                new ProjectStatusRequestDTO(ProjectStatus.COMPLETED, LocalDate.of(2026, 4, 1))))
                .isInstanceOf(InvalidRequestException.class);
    }

    // ---------- Helpers ----------

    private static ProjectUpdateRequestDTO updateRequest(Integer clientId, LocalDate start, LocalDate end) {
        return new ProjectUpdateRequestDTO(clientId, "  Blat kuchenny ", "opis", ProjectStatus.IN_PRODUCTION,
                start, end, "Polna", "1", "  ", "00-001", "Warszawa");
    }

    private static Client client(Integer id) {
        Client client = new Client();
        client.setId(id);
        return client;
    }

    private static Project project(Integer id) {
        Project project = new Project();
        project.setId(id);
        project.setClient(client(5));
        project.setProjectName("Nagrobek");
        project.setStatus(ProjectStatus.PENDING);
        project.setInstallationStreet("Lipowa");
        project.setInstallationBuildingNumber("2");
        project.setInstallationPostalCode("00-002");
        project.setInstallationCity("Kraków");
        return project;
    }
}
