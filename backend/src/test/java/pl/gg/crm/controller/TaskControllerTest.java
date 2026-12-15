package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.task.TaskEmployeeDTO;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.dto.task.TaskStatusRequestDTO;
import pl.gg.crm.dto.task.TaskSummaryResponseDTO;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.TaskService;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Warstwa HTTP zakładki "Zadania" z produkcyjną konfiguracją bezpieczeństwa. Serwis jest mockiem,
 * więc uprawnienia sprawdza {@code TaskServiceSecurityTest}.
 */
@WebMvcTest(controllers = TaskController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class TaskControllerTest {

    private static final String VALID_BODY = """
            {"name":"Pomiar blatu","description":"Pomiar u klienta","employeeId":5,"projectId":3,
             "deadline":"2026-12-20T15:00:00Z"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private TaskService taskService;

    // SecurityConfig wymaga UserDetailsService (logowanie), którego @WebMvcTest nie tworzy.
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void createReturns201WithLocation() throws Exception {
        given(taskService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/tasks/1")))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.completed").value(false))
                .andExpect(jsonPath("$.employee.id").value(5));

        ArgumentCaptor<TaskRequestDTO> request = ArgumentCaptor.forClass(TaskRequestDTO.class);
        verify(taskService).create(request.capture());
        assertThat(request.getValue().deadline()).isEqualTo(Instant.parse("2026-12-20T15:00:00Z"));
        assertThat(request.getValue().projectId()).isEqualTo(3);
    }

    @Test
    void createWithoutProjectAndDeadlineIsAccepted() throws Exception {
        given(taskService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Telefon\",\"description\":\"Oddzwonić\",\"employeeId\":5}"))
                .andExpect(status().isCreated());
    }

    @Test
    void createWithInvalidBodyReturns400AndDoesNotCallService() throws Exception {
        mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\" \",\"deadline\":\"1800-01-01T00:00:00Z\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.description").exists())
                .andExpect(jsonPath("$.errors.employeeId").exists())
                .andExpect(jsonPath("$.errors.deadlineSupported").exists());
        verifyNoInteractions(taskService);
    }

    @Test
    void listPassesFiltersAndDefaultPaging() throws Exception {
        given(filterTasks()).willReturn(page(response(1)));

        mvc.perform(get("/api/tasks").param("q", "blat").param("completed", "false").param("employeeId", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.totalElements").value(1));

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(taskService).filterTasks(eq("blat"), eq(false), eq(5), eq(null), eq(null), eq(null), eq(null), eq(null),
                pageable.capture());
        assertThat(pageable.getValue().getPageNumber()).isZero();
        assertThat(pageable.getValue().getPageSize()).isEqualTo(10);
        assertThat(pageable.getValue().getSort()).isEqualTo(TaskService.DEFAULT_SORT);
    }

    @Test
    void listAcceptsWhitelistedSort() throws Exception {
        given(filterTasks()).willReturn(page());

        mvc.perform(get("/api/tasks").param("sort", "name,desc").param("page", "2").param("size", "20"))
                .andExpect(status().isOk());

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(taskService).filterTasks(eq(null), eq(null), eq(null), eq(null), eq(null), eq(null), eq(null), eq(null),
                pageable.capture());
        assertThat(pageable.getValue().getSort()).isEqualTo(Sort.by(Sort.Direction.DESC, "name").and(Sort.by("id")));
        assertThat(pageable.getValue().getPageNumber()).isEqualTo(2);
    }

    @Test
    void listRejectsUnknownSortField() throws Exception {
        mvc.perform(get("/api/tasks").param("sort", "description"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(taskService);
    }

    @Test
    void listRejectsTooLongQuery() throws Exception {
        mvc.perform(get("/api/tasks").param("q", "x".repeat(101)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.q").exists());
        verifyNoInteractions(taskService);
    }

    @Test
    void listPassesProjectAndDateFilters() throws Exception {
        given(filterTasks()).willReturn(page());

        mvc.perform(get("/api/tasks").param("projectId", "3")
                        .param("deadlineFrom", "2026-12-01").param("deadlineTo", "2026-12-31")
                        .param("createdFrom", "2026-11-01").param("createdTo", "2026-11-30"))
                .andExpect(status().isOk());

        verify(taskService).filterTasks(eq(null), eq(null), eq(null), eq(3),
                eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 31)),
                eq(LocalDate.of(2026, 11, 1)), eq(LocalDate.of(2026, 11, 30)), any(Pageable.class));
    }

    @Test
    void listRejectsMalformedFilters() throws Exception {
        mvc.perform(get("/api/tasks").param("deadlineFrom", "yesterday")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/tasks").param("createdTo", "2026-12-01T10:00:00Z")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/tasks").param("projectId", "abc")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/tasks/my").param("deadlineTo", "31.12.2026")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/tasks/summary").param("createdFrom", "x")).andExpect(status().isBadRequest());
        verifyNoInteractions(taskService);
    }

    @Test
    void emptyDateFiltersFromFormAreAccepted() throws Exception {
        given(filterTasks()).willReturn(page());

        mvc.perform(get("/api/tasks").param("deadlineFrom", "").param("projectId", "")).andExpect(status().isOk());

        verify(taskService).filterTasks(eq(null), eq(null), eq(null), eq(null), eq(null), eq(null), eq(null), eq(null),
                any(Pageable.class));
    }

    @Test
    void invalidDateRangeFromServiceIsBadRequest() throws Exception {
        given(filterTasks()).willThrow(new InvalidRequestException("deadlineFrom must not be after deadlineTo"));

        mvc.perform(get("/api/tasks").param("deadlineFrom", "2026-12-31").param("deadlineTo", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("deadlineFrom must not be after deadlineTo"));
    }

    @Test
    void summaryPassesSameFiltersAsList() throws Exception {
        given(taskService.getSummary(any(), any(), any(), any(), any(), any(), any()))
                .willReturn(new TaskSummaryResponseDTO(3, 2, 1));

        mvc.perform(get("/api/tasks/summary").param("q", "blat").param("employeeId", "5").param("projectId", "3")
                        .param("deadlineFrom", "2026-12-01").param("deadlineTo", "2026-12-31")
                        .param("createdFrom", "2026-11-01").param("createdTo", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3));

        verify(taskService).getSummary("blat", 5, 3, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30));
    }

    @Test
    void summaryReturnsCounts() throws Exception {
        given(taskService.getSummary(null, 5, null, null, null, null, null))
                .willReturn(new TaskSummaryResponseDTO(12, 8, 4));

        mvc.perform(get("/api/tasks/summary").param("employeeId", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(12))
                .andExpect(jsonPath("$.todo").value(8))
                .andExpect(jsonPath("$.done").value(4));
    }

    @Test
    void getMissingTaskReturns404() throws Exception {
        given(taskService.getById(9)).willThrow(new ResourceNotFoundException("Task", 9));

        mvc.perform(get("/api/tasks/9"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Task with id 9 not found"));
    }

    @Test
    void updateReturns200() throws Exception {
        given(taskService.update(eq(1), any())).willReturn(response(1));

        mvc.perform(put("/api/tasks/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void updateStatusRequiresCompletedFlag() throws Exception {
        mvc.perform(patch("/api/tasks/1/status").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.completed").exists());
        verifyNoInteractions(taskService);
    }

    @Test
    void updateStatusPassesFlag() throws Exception {
        given(taskService.updateStatus(eq(1), any())).willReturn(response(1));

        mvc.perform(patch("/api/tasks/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                .andExpect(status().isOk());

        verify(taskService).updateStatus(1, new TaskStatusRequestDTO(true));
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/tasks/1")).andExpect(status().isNoContent());
        verify(taskService).delete(1);
    }

    @Test
    void myTasksDoNotTakeEmployeeFromRequest() throws Exception {
        given(filterMyTasks()).willReturn(page(response(1)));

        mvc.perform(get("/api/tasks/my").param("completed", "false").param("employeeId", "99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1));

        verify(taskService).filterMyTasks(eq(null), eq(false), eq(null), eq(null), eq(null), eq(null), eq(null),
                any(Pageable.class));
    }

    @Test
    void myTasksPassProjectAndDateFilters() throws Exception {
        given(filterMyTasks()).willReturn(page());

        mvc.perform(get("/api/tasks/my").param("projectId", "3").param("employeeId", "99")
                        .param("deadlineFrom", "2026-12-01").param("deadlineTo", "2026-12-31")
                        .param("createdFrom", "2026-11-01").param("createdTo", "2026-11-30"))
                .andExpect(status().isOk());

        verify(taskService).filterMyTasks(eq(null), eq(null), eq(3),
                eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 31)),
                eq(LocalDate.of(2026, 11, 1)), eq(LocalDate.of(2026, 11, 30)), any(Pageable.class));
    }

    @Test
    void myTaskPathIsNotTreatedAsTaskId() throws Exception {
        given(taskService.getMyTaskById(4)).willReturn(response(4));

        mvc.perform(get("/api/tasks/my/4")).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(4));

        verify(taskService).getMyTaskById(4);
    }

    @Test
    void completeMyTaskIgnoresBody() throws Exception {
        given(taskService.completeMyTask(4)).willReturn(response(4));

        mvc.perform(patch("/api/tasks/my/4/complete").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\":false,\"name\":\"inna\"}"))
                .andExpect(status().isOk());

        verify(taskService).completeMyTask(4);
    }

    @Test
    void foreignTaskOfEmployeeReturns404() throws Exception {
        given(taskService.completeMyTask(7)).willThrow(new ResourceNotFoundException("Task", 7));

        mvc.perform(patch("/api/tasks/my/7/complete")).andExpect(status().isNotFound());
    }

    @Test
    void anonymousRequestIsRejected() throws Exception {
        mvc.perform(get("/api/tasks/my").with(anonymous())).andExpect(status().isUnauthorized());
        verifyNoInteractions(taskService);
    }

    private PageResponse<TaskResponseDTO> filterTasks() {
        return taskService.filterTasks(any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    private PageResponse<TaskResponseDTO> filterMyTasks() {
        return taskService.filterMyTasks(any(), any(), any(), any(), any(), any(), any(), any());
    }

    private static TaskResponseDTO response(int id) {
        return new TaskResponseDTO(id, "Pomiar blatu", "Pomiar u klienta", false, null,
                Instant.parse("2026-12-20T15:00:00Z"), Instant.parse("2026-12-01T10:00:00Z"),
                new TaskEmployeeDTO(5, "Anna", "Nowak"), null);
    }

    private static PageResponse<TaskResponseDTO> page(TaskResponseDTO... content) {
        return new PageResponse<>(List.of(content), 0, 10, content.length, 1, true, true, false, false);
    }
}
