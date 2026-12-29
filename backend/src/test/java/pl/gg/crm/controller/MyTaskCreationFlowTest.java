package pl.gg.crm.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Task;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.mapper.TaskMapper;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.TaskRepository;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.security.user.CurrentEmployeeResolver;
import pl.gg.crm.service.TaskService;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * "Moje zadania": {@code POST /api/tasks/my} od HTTP przez prawdziwy {@link TaskService} (z {@code @PreAuthorize})
 * dla uprawnień prawdziwych ról z {@link EmployeeRole}. Mockiem są tylko repozytoria i ustalanie zalogowanego
 * pracownika - testy nie mają bazy, więc lista "Moich zadań" zwraca to, co zapisano, a to, że zapytanie listy
 * ogranicza się do zalogowanego, sprawdza {@code TaskServiceTest}.
 */
@WebMvcTest(controllers = TaskController.class)
@Import({SecurityTestConfig.class, TaskService.class, TaskMapper.class})
class MyTaskCreationFlowTest {

    private static final String BODY = """
            {"name":"Zamówić okucia","description":"Do kuchni Nowaków","deadline":"2026-12-20T15:00:00Z"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private TaskRepository taskRepository;

    @MockitoBean
    private EmployeeRepository employeeRepository;

    @MockitoBean
    private CurrentEmployeeResolver currentEmployeeResolver;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private final List<Task> saved = new ArrayList<>();

    @BeforeEach
    void setUp() {
        given(taskRepository.save(any())).willAnswer(invocation -> {
            Task task = invocation.getArgument(0);
            task.setId(saved.size() + 1);
            saved.add(task);
            return task;
        });
    }

    @Test
    void officeWorkerCreatesTaskAssignedToThemself() throws Exception {
        loggedInAs(employee(5, "Anna", "Nowak"));

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER))
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/tasks/my/1")))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Zamówić okucia"))
                .andExpect(jsonPath("$.status").value("TO_DO"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.employees.length()").value(1))
                .andExpect(jsonPath("$.employees[0].id").value(5));
    }

    @Test
    void ownerCreatesTaskAssignedToThemself() throws Exception {
        loggedInAs(employee(1, "Jan", "Właściciel"));

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OWNER))
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/tasks/my/1")))
                .andExpect(jsonPath("$.employees.length()").value(1))
                .andExpect(jsonPath("$.employees[0].id").value(1));
    }

    @Test
    void createdTaskIsVisibleInMyTasks() throws Exception {
        loggedInAs(employee(5, "Anna", "Nowak"));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
                .willAnswer(invocation -> new PageImpl<>(List.copyOf(saved)));
        given(taskRepository.findWithDetailsByIdAndAssignee(anyInt(), eq(5)))
                .willAnswer(invocation -> saved.stream()
                        .filter(task -> task.getId().equals(invocation.getArgument(0)))
                        .findFirst());

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER))
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Zamówić okucia"))
                .andExpect(jsonPath("$.content[0].employees[0].id").value(5));
        mvc.perform(get("/api/tasks/my/1").with(as(EmployeeRole.OFFICE_WORKER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employees[0].id").value(5));
    }

    @Test
    void employeeIdsInBodyAreIgnored() throws Exception {
        loggedInAs(employee(5, "Anna", "Nowak"));

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Telefon\",\"description\":\"Oddzwonić\",\"employeeIds\":[1,7]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employees.length()").value(1))
                .andExpect(jsonPath("$.employees[0].id").value(5));

        assertThat(saved).singleElement()
                .satisfies(task -> assertThat(task.getAssignees()).extracting(Employee::getId).containsExactly(5));
        verifyNoInteractions(employeeRepository);
    }

    @Test
    void productionWorkerCannotCreateTasks() throws Exception {
        loggedInAs(employee(9, "Piotr", "Stolarz"));

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.PRODUCTION_WORKER))
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isForbidden());

        verify(taskRepository, never()).save(any());
    }

    @Test
    void blankNameAndDescriptionReturn400() throws Exception {
        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" \",\"description\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.description").exists());

        verify(taskRepository, never()).save(any());
    }

    @Test
    void missingProjectReturns404() throws Exception {
        loggedInAs(employee(5, "Anna", "Nowak"));
        given(taskRepository.findProjectById(3)).willReturn(Optional.empty());

        mvc.perform(post("/api/tasks/my").with(as(EmployeeRole.OFFICE_WORKER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Telefon\",\"description\":\"Oddzwonić\",\"projectId\":3}"))
                .andExpect(status().isNotFound());

        verify(taskRepository, never()).save(any());
    }

    private void loggedInAs(Employee employee) {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee);
    }

    private static RequestPostProcessor as(EmployeeRole role) {
        return user(role.name()).authorities(role.getPermissions().stream()
                .map(permission -> new SimpleGrantedAuthority(permission.name()))
                .toList());
    }

    private static Employee employee(int id, String firstName, String lastName) {
        Employee employee = new Employee();
        employee.setId(id);
        employee.setFirstName(firstName);
        employee.setLastName(lastName);
        return employee;
    }
}
