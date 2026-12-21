package pl.gg.crm.service;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import pl.gg.crm.dto.task.MyTaskRequestDTO;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskStatusRequestDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.enums.TaskStatus;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.TaskMapper;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.TaskRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.LocalDate;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

/**
 * Uprawnienia na metodach {@link TaskService} dla prawdziwych ról z {@link EmployeeRole}: właściciel i pracownik
 * biurowy zarządzają zadaniami (ukrywanie zadań właściciela sprawdza {@code TaskServiceTest}), pracownik
 * produkcji ma wyłącznie widok własnych zadań i ich kończenie. Zadanie dla siebie ({@code createMyTask}) dodają
 * właściciel i pracownik biurowy, pracownik produkcji - nie.
 */
@SpringJUnitConfig(TaskServiceSecurityTest.Config.class)
class TaskServiceSecurityTest {

    @Configuration
    @EnableMethodSecurity
    @Import({TaskService.class, TaskMapper.class})
    static class Config {
    }

    private static final TaskRequestDTO REQUEST = new TaskRequestDTO("Pomiar", "Opis", Set.of(5), null, null);
    private static final MyTaskRequestDTO MY_REQUEST = new MyTaskRequestDTO("Okucia", "Zamówić", null, null);

    @Autowired
    private TaskService taskService;

    @MockitoBean
    private TaskRepository taskRepository;

    @MockitoBean
    private EmployeeRepository employeeRepository;

    @MockitoBean
    private CurrentEmployeeResolver currentEmployeeResolver;

    private final Employee me = new Employee();

    @BeforeEach
    void setUp() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
        me.setId(5);
        given(currentEmployeeResolver.currentEmployee()).willReturn(me);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ownerCanManageAllTasks() {
        runAs(EmployeeRole.OWNER);

        assertAllowed(() -> taskService.filterTasks(null, null, null, null, null, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> taskService.getSummary(null, null, null, null, null, null, null));
        assertAllowed(() -> taskService.getById(1));
        assertAllowed(() -> taskService.create(REQUEST));
        assertAllowed(() -> taskService.update(1, REQUEST));
        assertAllowed(() -> taskService.updateStatus(1, new TaskStatusRequestDTO(TaskStatus.IN_PROGRESS)));
        assertAllowed(() -> taskService.delete(1));
        assertAllowed(() -> taskService.filterMyTasks(null, null, null, null, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> taskService.startMyTask(1));
        assertAllowed(() -> taskService.completeMyTask(1));
        assertAllowed(() -> taskService.createMyTask(MY_REQUEST));
    }

    @Test
    void officeWorkerManagesTasksAndOwnTasks() {
        runAs(EmployeeRole.OFFICE_WORKER);

        assertAllowed(() -> taskService.filterTasks(null, null, null, null, null, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> taskService.filterTasks(null, null, 5, 3, LocalDate.of(2026, 12, 1), null, null, null,
                Pageable.unpaged()));
        assertAllowed(() -> taskService.getSummary(null, null, null, null, null, null, null));
        assertAllowed(() -> taskService.getById(1));
        assertAllowed(() -> taskService.create(REQUEST));
        assertAllowed(() -> taskService.update(1, REQUEST));
        assertAllowed(() -> taskService.updateStatus(1, new TaskStatusRequestDTO(TaskStatus.IN_PROGRESS)));
        assertAllowed(() -> taskService.delete(1));
        assertAllowed(() -> taskService.filterMyTasks(null, null, null, null, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> taskService.getMyTaskById(1));
        assertAllowed(() -> taskService.startMyTask(1));
        assertAllowed(() -> taskService.completeMyTask(1));
    }

    @Test
    void officeWorkerCreatesTasksForThemself() {
        runAs(EmployeeRole.OFFICE_WORKER);
        assertAllowed(() -> taskService.createMyTask(MY_REQUEST));
    }

    @Test
    void productionWorkerSeesAndCompletesOnlyOwnTasks() {
        runAs(EmployeeRole.PRODUCTION_WORKER);
        assertEmployeeAccessOnly();
    }

    @Test
    void productionWorkerCannotCreateTasks() {
        runAs(EmployeeRole.PRODUCTION_WORKER);
        assertDenied(() -> taskService.createMyTask(MY_REQUEST));
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void roleWithoutPermissionsIsDenied() {
        assertThatThrownBy(() -> taskService.filterTasks(null, null, null, null,
                null, null, null, null, Pageable.unpaged()))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> taskService.filterMyTasks(null, null, null,
                null, null, null, null, Pageable.unpaged()))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> taskService.startMyTask(1)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> taskService.createMyTask(MY_REQUEST)).isInstanceOf(AccessDeniedException.class);
    }

    private void assertEmployeeAccessOnly() {
        assertAllowed(() -> taskService.filterMyTasks(null, null, null, null, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> taskService.filterMyTasks("blat", Set.of(TaskStatus.TO_DO), 3, LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30), Pageable.unpaged()));
        assertAllowed(() -> taskService.getMyTaskById(1));
        assertAllowed(() -> taskService.startMyTask(1));
        assertAllowed(() -> taskService.completeMyTask(1));

        assertDenied(() -> taskService.filterTasks(null, null, null, null, null, null, null, null, Pageable.unpaged()));
        assertDenied(() -> taskService.filterTasks(null, null, 5, null, null, null, null, null, Pageable.unpaged()));
        assertDenied(() -> taskService.filterTasks(null, null, null, 3, LocalDate.of(2026, 12, 1), null, null, null,
                Pageable.unpaged()));
        assertDenied(() -> taskService.getSummary(null, null, null, null, null, null, null));
        assertDenied(() -> taskService.getSummary(null, 5, 3, LocalDate.of(2026, 12, 1), null, null, null));
        assertDenied(() -> taskService.getById(1));
        assertDenied(() -> taskService.create(REQUEST));
        assertDenied(() -> taskService.update(1, REQUEST));
        assertDenied(() -> taskService.updateStatus(1, new TaskStatusRequestDTO(TaskStatus.IN_PROGRESS)));
        assertDenied(() -> taskService.delete(1));
    }

    /** Uprawnienia roli w tokenie i to samo stanowisko u zalogowanego pracownika. */
    private void runAs(EmployeeRole role) {
        me.setPosition(role);
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("user", null,
                role.getPermissions().stream().map(permission -> new SimpleGrantedAuthority(permission.name())).toList()));
    }

    /** Wywołanie przechodzi przez {@code @PreAuthorize}; brak rekordu (404) nie ma tu znaczenia. */
    private static void assertAllowed(ThrowingCallable call) {
        assertThatCode(() -> {
            try {
                call.call();
            } catch (ResourceNotFoundException ignored) {
                // doszło do logiki serwisu
            }
        }).doesNotThrowAnyException();
    }

    private static void assertDenied(ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOf(AccessDeniedException.class);
    }
}
