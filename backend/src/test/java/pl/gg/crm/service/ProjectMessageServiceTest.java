package pl.gg.crm.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectMessageRequestDTO;
import pl.gg.crm.dto.project.ProjectMessageResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.ProjectMessage;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ProjectMessageRepository;
import pl.gg.crm.repository.ProjectRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Czat projektu razem z uprawnieniami dla prawdziwych ról z {@link EmployeeRole}.
 */
@SpringJUnitConfig(ProjectMessageServiceTest.Config.class)
class ProjectMessageServiceTest {

    @Configuration
    @EnableMethodSecurity
    @Import(ProjectMessageService.class)
    static class Config {
    }

    private static final Pageable PAGEABLE = PageRequest.of(0, 10, ProjectMessageService.DEFAULT_SORT);
    private static final ProjectMessageRequestDTO REQUEST = new ProjectMessageRequestDTO("  Pomiar jutro o 9 ");

    @Autowired
    private ProjectMessageService projectMessageService;

    @MockitoBean
    private ProjectMessageRepository projectMessageRepository;

    @MockitoBean
    private ProjectRepository projectRepository;

    @MockitoBean
    private CurrentEmployeeResolver currentEmployeeResolver;

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @ParameterizedTest
    @EnumSource(EmployeeRole.class)
    void everyRoleCanSendMessageAsThemselves(EmployeeRole role) {
        runAs(role.getPermissions().stream().map(Enum::name).toArray(String[]::new));
        Project project = new Project();
        when(projectRepository.findById(3)).thenReturn(Optional.of(project));
        when(currentEmployeeResolver.currentEmployee()).thenReturn(employee());
        when(projectMessageRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectMessageResponseDTO result = projectMessageService.sendMessage(3, REQUEST);

        ArgumentCaptor<ProjectMessage> saved = ArgumentCaptor.forClass(ProjectMessage.class);
        verify(projectMessageRepository).save(saved.capture());
        assertThat(saved.getValue().getProject()).isSameAs(project);
        assertThat(result.content()).isEqualTo("Pomiar jutro o 9");
        assertThat(result.author().id()).isEqualTo(2);
        assertThat(result.createdAt()).isNotNull();
    }

    @Test
    void returnsMessagesAlsoWhenAuthorWasDeleted() {
        runAs("PROJECT_READ");
        when(projectRepository.existsById(3)).thenReturn(true);
        when(projectMessageRepository.findByProject_Id(3, PAGEABLE))
                .thenReturn(new PageImpl<>(List.of(message(8, null), message(7, employee())), PAGEABLE, 2));

        PageResponse<ProjectMessageResponseDTO> result = projectMessageService.getMessages(3, PAGEABLE);

        assertThat(result.content()).extracting(ProjectMessageResponseDTO::id).containsExactly(8, 7);
        assertThat(result.content().get(0).author()).isNull();
        assertThat(result.content().get(1).author().lastName()).isEqualTo("Kowalski");
    }

    @Test
    void throwsWhenProjectDoesNotExist() {
        runAs("PROJECT_READ");
        when(projectRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectMessageService.getMessages(99, PAGEABLE))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> projectMessageService.sendMessage(99, REQUEST))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(projectMessageRepository, never()).save(any());
    }

    @Test
    void deniesAccessWithoutProjectRead() {
        runAs("CLIENT_READ");

        assertThatThrownBy(() -> projectMessageService.getMessages(3, PAGEABLE))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> projectMessageService.sendMessage(3, REQUEST))
                .isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(projectRepository, projectMessageRepository);
    }

    private static void runAs(String... authorities) {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("user", null, authorities));
    }

    private static Employee employee() {
        Employee employee = new Employee();
        employee.setId(2);
        employee.setFirstName("Jan");
        employee.setLastName("Kowalski");
        return employee;
    }

    private static ProjectMessage message(Integer id, Employee author) {
        ProjectMessage message = new ProjectMessage();
        message.setId(id);
        message.setContent("Treść");
        message.setAuthor(author);
        return message;
    }
}
