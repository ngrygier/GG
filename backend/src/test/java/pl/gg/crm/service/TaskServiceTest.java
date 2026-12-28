package pl.gg.crm.service;

import jakarta.persistence.criteria.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.task.MyTaskRequestDTO;
import pl.gg.crm.dto.task.TaskEmployeeDTO;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.dto.task.TaskStatusRequestDTO;
import pl.gg.crm.dto.task.TaskSummaryResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.Task;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.enums.TaskStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.TaskMapper;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.TaskRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;
import pl.gg.crm.support.CriteriaMocks;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyChar;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static pl.gg.crm.enums.TaskStatus.DONE;
import static pl.gg.crm.enums.TaskStatus.IN_PROGRESS;
import static pl.gg.crm.enums.TaskStatus.TO_DO;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private CurrentEmployeeResolver currentEmployeeResolver;

    private TaskService service() {
        return new TaskService(taskRepository, employeeRepository, new TaskMapper(), currentEmployeeResolver);
    }

    /** Domyślnie zalogowany jest właściciel (bez ograniczeń); testy pracowników ustawiają własnego. */
    @BeforeEach
    void actAsOwner() {
        lenient().when(currentEmployeeResolver.currentEmployee()).thenReturn(owner(1));
    }

    private void actAs(Employee employee) {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee);
    }

    // --- tworzenie i edycja (właściciel) ---

    @Test
    void createAssignsEmployeeAndProjectAndStartsAsTodo() {
        given(employeeRepository.findAllById(Set.of(5))).willReturn(List.of(employee(5)));
        given(taskRepository.findProjectById(3)).willReturn(Optional.of(project(3)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
        Instant deadline = Instant.parse("2026-12-20T15:00:00.123456789Z");

        TaskResponseDTO response = service().create(new TaskRequestDTO(" Pomiar ", " Opis ", Set.of(5), 3, deadline));

        ArgumentCaptor<Task> saved = ArgumentCaptor.forClass(Task.class);
        verify(taskRepository).save(saved.capture());
        Task task = saved.getValue();
        assertThat(task.getName()).isEqualTo("Pomiar");
        assertThat(task.getDescription()).isEqualTo("Opis");
        assertThat(task.getStatus()).isEqualTo(TO_DO);
        assertThat(task.getCompletedAt()).isNull();
        assertThat(task.getCreatedAt()).isNotNull();
        assertThat(task.getDeadline()).isEqualTo(Instant.parse("2026-12-20T15:00:00.123456Z"));
        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactly(5);
        assertThat(response.project().name()).isEqualTo("Projekt 3");
    }

    @Test
    void createWithoutProjectLeavesProjectEmpty() {
        given(employeeRepository.findAllById(Set.of(5))).willReturn(List.of(employee(5)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        TaskResponseDTO response = service().create(new TaskRequestDTO("Telefon", "Oddzwonić", Set.of(5), null, null));

        assertThat(response.project()).isNull();
        assertThat(response.deadline()).isNull();
        verify(taskRepository, never()).findProjectById(any());
    }

    @Test
    void createWithMissingEmployeeReturnsNotFound() {
        given(employeeRepository.findAllById(Set.of(5))).willReturn(List.of());

        assertThatThrownBy(() -> service().create(new TaskRequestDTO("A", "B", Set.of(5), null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Employee with id 5 not found");
        verify(taskRepository, never()).save(any());
    }

    @Test
    void createAssignsSeveralEmployeesAndListsThemSortedByName() {
        Employee kowalskaEwa = employee(7, "Ewa", "Kowalska");
        Employee nowakAnna = employee(5, "Anna", "Nowak");
        Employee kowalskaAnna = employee(6, "Anna", "Kowalska");
        given(employeeRepository.findAllById(Set.of(5, 6, 7))).willReturn(List.of(nowakAnna, kowalskaEwa, kowalskaAnna));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        TaskResponseDTO response = service().create(new TaskRequestDTO("Montaż", "Montaż u klienta",
                Set.of(7, 5, 6), null, null));

        ArgumentCaptor<Task> saved = ArgumentCaptor.forClass(Task.class);
        verify(taskRepository).save(saved.capture());
        assertThat(saved.getValue().getAssignees()).containsExactlyInAnyOrder(nowakAnna, kowalskaEwa, kowalskaAnna);
        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactly(6, 7, 5);
    }

    @Test
    void createLooksUpAllEmployeesInOneQuery() {
        given(employeeRepository.findAllById(Set.of(5, 6))).willReturn(List.of(employee(5), employee(6)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        service().create(new TaskRequestDTO("A", "B", Set.of(6, 5), null, null));

        verify(employeeRepository).findAllById(Set.of(5, 6));
        verify(employeeRepository, never()).findById(any());
    }

    @Test
    void createWithOneMissingOfSeveralEmployeesReturnsNotFoundForSmallestMissingId() {
        given(employeeRepository.findAllById(Set.of(5, 8, 9))).willReturn(List.of(employee(5)));

        assertThatThrownBy(() -> service().create(new TaskRequestDTO("A", "B", Set.of(9, 5, 8), null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Employee with id 8 not found");
        verify(taskRepository, never()).save(any());
    }

    @Test
    void createWithMissingProjectReturnsNotFound() {
        given(employeeRepository.findAllById(Set.of(5))).willReturn(List.of(employee(5)));
        given(taskRepository.findProjectById(3)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().create(new TaskRequestDTO("A", "B", Set.of(5), 3, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Project with id 3 not found");
        verify(taskRepository, never()).save(any());
    }

    @Test
    void updateChangesEmployeeProjectAndDeadlineButNotStatus() {
        Task task = task(1, employee(5), DONE);
        task.setProject(project(3));
        Instant completedAt = task.getCompletedAt();
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(6))).willReturn(List.of(employee(6)));

        TaskResponseDTO response = service().update(1, new TaskRequestDTO("Nowa", "Nowy opis", Set.of(6), null,
                Instant.parse("2027-01-10T09:00:00Z")));

        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactly(6);
        assertThat(task.getProject()).isNull();
        assertThat(task.getDeadline()).isEqualTo(Instant.parse("2027-01-10T09:00:00Z"));
        assertThat(task.getStatus()).isEqualTo(DONE);
        assertThat(task.getCompletedAt()).isEqualTo(completedAt);
        assertThat(response.name()).isEqualTo("Nowa");
    }

    @Test
    void updateReplacesWholeSetOfAssignees() {
        Task task = task(1, List.of(employee(5), employee(6)), IN_PROGRESS);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(6, 7))).willReturn(List.of(employee(6), employee(7)));

        TaskResponseDTO response = service().update(1, new TaskRequestDTO("A", "B", Set.of(6, 7), null, null));

        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactlyInAnyOrder(6, 7);
        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactly(6, 7);
        assertThat(task.getStatus()).isEqualTo(IN_PROGRESS);
    }

    @Test
    void updateWithMissingEmployeeKeepsCurrentAssignees() {
        Task task = task(1, List.of(employee(5), employee(6)), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(5, 9))).willReturn(List.of(employee(5)));

        assertThatThrownBy(() -> service().update(1, new TaskRequestDTO("A", "B", Set.of(5, 9), null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Employee with id 9 not found");
        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactlyInAnyOrder(5, 6);
    }

    @Test
    void updateMissingTaskReturnsNotFound() {
        given(taskRepository.findWithDetailsById(9)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().update(9, new TaskRequestDTO("A", "B", Set.of(5), null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 9 not found");
    }

    @Test
    void ownerCanChangeStatusInAnyDirection() {
        Task task = task(1, employee(5), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));

        TaskResponseDTO response = service().updateStatus(1, new TaskStatusRequestDTO(IN_PROGRESS));
        assertThat(response.status()).isEqualTo(IN_PROGRESS);
        assertThat(task.getCompletedAt()).isNull();

        service().updateStatus(1, new TaskStatusRequestDTO(DONE));
        assertThat(task.getStatus()).isEqualTo(DONE);
        assertThat(task.getCompletedAt()).isNotNull();

        service().updateStatus(1, new TaskStatusRequestDTO(IN_PROGRESS));
        assertThat(task.getStatus()).isEqualTo(IN_PROGRESS);
        assertThat(task.getCompletedAt()).isNull();

        service().updateStatus(1, new TaskStatusRequestDTO(DONE));
        service().updateStatus(1, new TaskStatusRequestDTO(TO_DO));
        assertThat(task.getStatus()).isEqualTo(TO_DO);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void deleteRemovesTask() {
        Task task = task(1, employee(5), TO_DO);
        given(taskRepository.findById(1)).willReturn(Optional.of(task));

        service().delete(1);

        verify(taskRepository).delete(task);
    }

    @Test
    void deleteMissingTaskReturnsNotFound() {
        given(taskRepository.findById(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().delete(1)).isInstanceOf(ResourceNotFoundException.class);
        verify(taskRepository, never()).delete(any(Task.class));
    }

    // --- lista i podsumowanie (właściciel) ---

    @Test
    void listMapsPageWithEmployeeAndProject() {
        Task task = task(1, employee(5), TO_DO);
        task.setProject(project(3));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
                .willReturn(new PageImpl<>(List.of(task), Pageable.ofSize(10), 1));

        PageResponse<TaskResponseDTO> page = service().filterTasks("pomiar", Set.of(TO_DO), 5, null,
                null, null, null, null, Pageable.ofSize(10));

        assertThat(page.totalElements()).isEqualTo(1);
        assertThat(page.content()).singleElement().satisfies(response -> {
            assertThat(response.employees()).extracting(TaskEmployeeDTO::lastName).containsExactly("Nowak5");
            assertThat(response.project().id()).isEqualTo(3);
        });
    }

    @Test
    void listShowsTaskWhoseEmployeesWereDeletedWithEmptyList() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
                .willReturn(new PageImpl<>(List.of(task(1, List.of(), TO_DO))));

        PageResponse<TaskResponseDTO> page = service().filterTasks(null, null, null, null,
                null, null, null, null, Pageable.ofSize(10));

        assertThat(page.content()).singleElement().satisfies(response ->
                assertThat(response.employees()).isEmpty());
    }

    @Test
    void summaryCountsTodoAsTotalMinusInProgressAndDone() {
        given(taskRepository.count(any(Specification.class))).willReturn(12L, 3L, 4L);

        TaskSummaryResponseDTO summary = service().getSummary(null, 5, null, null, null, null, null);

        assertThat(summary).isEqualTo(new TaskSummaryResponseDTO(12, 5, 3, 4));
        verify(taskRepository, times(3)).count(any(Specification.class));
    }

    @Test
    void listCombinesNameStatusAndEmployeeFilters() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(" Blat_% ", Set.of(TO_DO), 5, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.cb).like(criteria.lower("name"), "%blat\\_\\%%", '\\');
        verify(criteria.path("status")).in(List.of(TO_DO));
        verifyAssignedTo(criteria, 5);
    }

    @Test
    void listWithoutFiltersHasNoConditions() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(" ", null, null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.cb, never()).like(any(), anyString(), anyChar());
        verify(criteria.cb, never()).equal(any(), any(Object.class));
        verify(criteria.cb, never()).greaterThanOrEqualTo(any(), any(Instant.class));
        verify(criteria.cb, never()).lessThan(any(), any(Instant.class));
        verify(criteria.path("status"), never()).in(anyCollection());
    }

    @Test
    void emptyStatusSetMeansAllStatuses() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(null, Set.of(), null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.path("status"), never()).in(anyCollection());
    }

    @Test
    void listFiltersByAnyOfSeveralStatuses() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(null, List.of(TO_DO, IN_PROGRESS, TO_DO), null, null, null, null, null, null,
                Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.path("status")).in(List.of(TO_DO, IN_PROGRESS));
        verify(criteria.query, never()).subquery(any(Class.class));
        verify(criteria.cb, never()).exists(any());
    }

    @Test
    void listFiltersByProjectAndWholeDaysInWarsaw() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(null, null, null, 3, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 7, 1), LocalDate.of(2026, 7, 31), Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.cb).equal(criteria.path("project.id"), 3);
        // zima: UTC+1
        verify(criteria.cb).greaterThanOrEqualTo(criteria.path("deadline"), Instant.parse("2026-11-30T23:00:00Z"));
        verify(criteria.cb).lessThan(criteria.path("deadline"), Instant.parse("2026-12-31T23:00:00Z"));
        // lato: UTC+2
        verify(criteria.cb).greaterThanOrEqualTo(criteria.path("createdAt"), Instant.parse("2026-06-30T22:00:00Z"));
        verify(criteria.cb).lessThan(criteria.path("createdAt"), Instant.parse("2026-07-31T22:00:00Z"));
    }

    @Test
    void listAcceptsSingleDayRangeAndOneSidedBounds() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(null, null, null, null, LocalDate.of(2026, 12, 14), LocalDate.of(2026, 12, 14),
                null, LocalDate.of(9999, 12, 31), Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        Path<?> projectId = criteria.path("project.id");
        verify(criteria.cb).greaterThanOrEqualTo(criteria.path("deadline"), Instant.parse("2026-12-13T23:00:00Z"));
        verify(criteria.cb).lessThan(criteria.path("deadline"), Instant.parse("2026-12-14T23:00:00Z"));
        verify(criteria.cb).lessThan(criteria.path("createdAt"), LocalDate.of(10000, 1, 1)
                .atStartOfDay(ZoneId.of("Europe/Warsaw")).toInstant());
        verify(criteria.cb, never()).greaterThanOrEqualTo(eq(criteria.path("createdAt")), any(Instant.class));
        verify(criteria.cb, never()).equal(eq(projectId), any(Object.class));
    }

    @Test
    void listRejectsReversedDeadlineRange() {
        assertThatThrownBy(() -> service().filterTasks(null, null, null, null,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1), null, null, Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("deadlineFrom must not be after deadlineTo");
        verifyNoInteractions(taskRepository);
    }

    @Test
    void listRejectsReversedCreatedRange() {
        assertThatThrownBy(() -> service().filterTasks(null, null, null, null, null, null,
                LocalDate.of(2026, 12, 2), LocalDate.of(2026, 12, 1), Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("createdFrom must not be after createdTo");
        verifyNoInteractions(taskRepository);
    }

    @Test
    void listRejectsDatesOutsideSupportedRange() {
        assertThatThrownBy(() -> service().filterTasks(null, null, null, null,
                LocalDate.of(1899, 12, 31), null, null, null, Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("deadlineFrom and deadlineTo must be between 1900-01-01 and 9999-12-31");
        assertThatThrownBy(() -> service().filterTasks(null, null, null, null, null, null,
                null, LocalDate.of(10000, 1, 1), Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("createdFrom and createdTo must be between 1900-01-01 and 9999-12-31");
        verifyNoInteractions(taskRepository);
    }

    @Test
    void summaryUsesSameProjectAndDateFiltersForBothCounts() {
        given(taskRepository.count(any(Specification.class))).willReturn(3L, 1L, 1L);

        service().getSummary(null, 5, 3, LocalDate.of(2026, 12, 1), null, null, LocalDate.of(2026, 12, 14));

        ArgumentCaptor<Specification<Task>> specs = ArgumentCaptor.forClass(Specification.class);
        verify(taskRepository, times(3)).count(specs.capture());
        for (Specification<Task> spec : specs.getAllValues()) {
            CriteriaMocks<Task> criteria = new CriteriaMocks<>();
            criteria.apply(spec);
            verifyAssignedTo(criteria, 5);
            verify(criteria.cb).equal(criteria.path("project.id"), 3);
            verify(criteria.cb).greaterThanOrEqualTo(criteria.path("deadline"), Instant.parse("2026-11-30T23:00:00Z"));
            verify(criteria.cb).lessThan(criteria.path("createdAt"), Instant.parse("2026-12-14T23:00:00Z"));
        }
    }

    @Test
    void summaryRejectsReversedRange() {
        assertThatThrownBy(() -> service().getSummary(null, null, null, null, null,
                LocalDate.of(2026, 12, 2), LocalDate.of(2026, 12, 1)))
                .isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(taskRepository);
    }

    @Test
    void summaryCountsEachStatusWithAdditionalStatusCondition() {
        given(taskRepository.count(any(Specification.class))).willReturn(3L, 1L, 1L);

        service().getSummary(null, 5, null, null, null, null, null);

        ArgumentCaptor<Specification<Task>> specs = ArgumentCaptor.forClass(Specification.class);
        verify(taskRepository, times(3)).count(specs.capture());
        CriteriaMocks<Task> total = new CriteriaMocks<>();
        total.apply(specs.getAllValues().get(0));
        verifyAssignedTo(total, 5);
        verify(total.path("status"), never()).in(anyCollection());
        CriteriaMocks<Task> inProgress = new CriteriaMocks<>();
        inProgress.apply(specs.getAllValues().get(1));
        verifyAssignedTo(inProgress, 5);
        verify(inProgress.path("status")).in(List.of(IN_PROGRESS));
        CriteriaMocks<Task> done = new CriteriaMocks<>();
        done.apply(specs.getAllValues().get(2));
        verifyAssignedTo(done, 5);
        verify(done.path("status")).in(List.of(DONE));
    }

    // --- pracownik: tylko własne zadania ---

    @Test
    void myTasksAreAlwaysRestrictedToCurrentEmployee() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterMyTasks("blat", null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verifyAssignedTo(criteria, 5);
        verify(criteria.cb).like(criteria.lower("name"), "%blat%", '\\');
    }

    @Test
    void myTasksWithNewFiltersStayRestrictedToCurrentEmployee() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterMyTasks(null, Set.of(IN_PROGRESS), 3, null, LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 12, 1), null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verifyAssignedTo(criteria, 5);
        verify(criteria.cb).equal(criteria.path("project.id"), 3);
        verify(criteria.path("status")).in(List.of(IN_PROGRESS));
        verify(criteria.cb).lessThan(criteria.path("deadline"), Instant.parse("2026-12-31T23:00:00Z"));
        verify(criteria.cb).greaterThanOrEqualTo(criteria.path("createdAt"), Instant.parse("2026-11-30T23:00:00Z"));
    }

    @Test
    void myTasksRejectReversedRange() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        assertThatThrownBy(() -> service().filterMyTasks(null, null, null,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1), null, null, Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(taskRepository);
    }

    @Test
    void myTasksUseEmployeeOfCurrentUser() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
                .willReturn(new PageImpl<>(List.of(task(1, employee(5), TO_DO))));

        PageResponse<TaskResponseDTO> page = service().filterMyTasks(null, Set.of(TO_DO), null,
                null, null, null, null, Pageable.ofSize(10));

        assertThat(page.content()).singleElement().extracting(response -> response.employees().getFirst().id()).isEqualTo(5);
        verify(currentEmployeeResolver).currentEmployee();
    }

    @Test
    void createMyTaskAssignsOnlyCurrentEmployeeAndStartsAsTodo() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findProjectById(3)).willReturn(Optional.of(project(3)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
        Instant deadline = Instant.parse("2026-12-20T15:00:00.123456789Z");

        TaskResponseDTO response = service().createMyTask(new MyTaskRequestDTO(" Okucia ", " Zamówić ", 3, deadline));

        ArgumentCaptor<Task> saved = ArgumentCaptor.forClass(Task.class);
        verify(taskRepository).save(saved.capture());
        Task task = saved.getValue();
        assertThat(task.getName()).isEqualTo("Okucia");
        assertThat(task.getDescription()).isEqualTo("Zamówić");
        assertThat(task.getStatus()).isEqualTo(TO_DO);
        assertThat(task.getCompletedAt()).isNull();
        assertThat(task.getCreatedAt()).isNotNull();
        assertThat(task.getDeadline()).isEqualTo(Instant.parse("2026-12-20T15:00:00.123456Z"));
        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactly(5);
        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactly(5);
        assertThat(response.project().name()).isEqualTo("Projekt 3");
        verifyNoInteractions(employeeRepository);
    }

    @Test
    void createMyTaskWithoutProjectLeavesProjectEmpty() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        TaskResponseDTO response = service().createMyTask(new MyTaskRequestDTO("Telefon", "Oddzwonić", null, null));

        assertThat(response.project()).isNull();
        assertThat(response.deadline()).isNull();
        verify(taskRepository, never()).findProjectById(any());
    }

    @Test
    void createMyTaskWithMissingProjectReturnsNotFound() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findProjectById(3)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().createMyTask(new MyTaskRequestDTO("A", "B", 3, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Project with id 3 not found");
        verify(taskRepository, never()).save(any());
    }

    @Test
    void createdMyTaskMatchesMyTasksOfItsAuthor() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().createMyTask(new MyTaskRequestDTO("Telefon", "Oddzwonić", null, null));
        service().filterMyTasks(null, null, null, null, null, null, null, Pageable.ofSize(10));

        ArgumentCaptor<Task> saved = ArgumentCaptor.forClass(Task.class);
        verify(taskRepository).save(saved.capture());
        // lista "Moich zadań" filtruje po przypisanym = zalogowany, a nowe zadanie ma właśnie jego wśród przypisanych
        assertThat(saved.getValue().getAssignees()).extracting(Employee::getId).containsExactly(5);
        verifyAssignedTo(applyCapturedSpecification(), 5);
    }

    @Test
    void employeeStartsOwnTask() {
        Task task = task(1, employee(5), TO_DO);
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));

        TaskResponseDTO response = service().startMyTask(1);

        assertThat(response.status()).isEqualTo(IN_PROGRESS);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void startingTaskInProgressChangesNothing() {
        Task task = task(1, employee(5), IN_PROGRESS);
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));

        TaskResponseDTO response = service().startMyTask(1);

        assertThat(response.status()).isEqualTo(IN_PROGRESS);
    }

    @Test
    void employeeCannotStartDoneTask() {
        Task task = task(1, employee(5), DONE);
        Instant completedAt = task.getCompletedAt();
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));

        assertThatThrownBy(() -> service().startMyTask(1))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Task 1 is already done and cannot be started again");
        assertThat(task.getStatus()).isEqualTo(DONE);
        assertThat(task.getCompletedAt()).isEqualTo(completedAt);
    }

    @Test
    void eachOfSeveralAssigneesSeesTaskWithAllAssignees() {
        Task task = task(1, List.of(employee(5), employee(6)), TO_DO);
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 6)).willReturn(Optional.of(task));

        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        assertThat(service().getMyTaskById(1).employees()).extracting(TaskEmployeeDTO::id).containsExactly(5, 6);

        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(6));
        assertThat(service().getMyTaskById(1).employees()).extracting(TaskEmployeeDTO::id).containsExactly(5, 6);
    }

    @Test
    void statusIsSharedByAllAssignees() {
        Task task = task(1, List.of(employee(5), employee(6)), TO_DO);
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 6)).willReturn(Optional.of(task));

        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        service().completeMyTask(1);

        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(6));
        assertThat(service().getMyTaskById(1).status()).isEqualTo(DONE);
        assertThatThrownBy(() -> service().startMyTask(1)).isInstanceOf(BusinessRuleViolationException.class);
    }

    @Test
    void employeeNotAmongAssigneesCannotReadTask() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(7));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 7)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().getMyTaskById(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 1 not found");
    }

    @Test
    void employeeCannotStartSomeoneElsesTask() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(7, 5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().startMyTask(7))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 7 not found");
    }

    @Test
    void employeeCompletesOwnTaskFromToDoOrInProgress() {
        Task todo = task(1, employee(5), TO_DO);
        Task inProgress = task(2, employee(5), IN_PROGRESS);
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(todo));
        given(taskRepository.findWithDetailsByIdAndAssignee(2, 5)).willReturn(Optional.of(inProgress));

        assertThat(service().completeMyTask(1).status()).isEqualTo(DONE);
        assertThat(service().completeMyTask(2).status()).isEqualTo(DONE);
        assertThat(todo.getCompletedAt()).isNotNull();
        assertThat(inProgress.getCompletedAt()).isNotNull();
    }

    @Test
    void completingAlreadyCompletedTaskChangesNothing() {
        Task task = task(1, employee(5), DONE);
        Instant completedAt = task.getCompletedAt();
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(1, 5)).willReturn(Optional.of(task));

        TaskResponseDTO response = service().completeMyTask(1);

        assertThat(response.status()).isEqualTo(DONE);
        assertThat(task.getCompletedAt()).isEqualTo(completedAt);
    }

    @Test
    void employeeCannotCompleteSomeoneElsesTask() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(7, 5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().completeMyTask(7))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 7 not found");
    }

    @Test
    void employeeCannotReadSomeoneElsesTask() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(employee(5));
        given(taskRepository.findWithDetailsByIdAndAssignee(7, 5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().getMyTaskById(7)).isInstanceOf(ResourceNotFoundException.class);
        verify(taskRepository, never()).findWithDetailsById(any());
    }

    // --- pracownik biurowy: zarządzanie bez zadań właściciela ---

    @Test
    void officeWorkerCreatesTaskForOfficeAndProductionWorkersIncludingSelf() {
        Employee me = officeWorker(5);
        actAs(me);
        given(employeeRepository.findAllById(Set.of(5, 6, 7)))
                .willReturn(List.of(me, officeWorker(6), productionWorker(7)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        TaskResponseDTO response = service().create(new TaskRequestDTO("Montaż", "Opis", Set.of(5, 6, 7), null, null));

        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactlyInAnyOrder(5, 6, 7);
        assertThat(response.status()).isEqualTo(TO_DO);
    }

    @Test
    void officeWorkerCannotAssignOwnerWhenCreating() {
        actAs(officeWorker(5));
        given(employeeRepository.findAllById(Set.of(1, 6))).willReturn(List.of(owner(1), productionWorker(6)));

        assertThatThrownBy(() -> service().create(new TaskRequestDTO("A", "B", Set.of(1, 6), null, null)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Only the owner can assign a task to the owner");
        verify(taskRepository, never()).save(any());
    }

    @Test
    void officeWorkerCannotAssignOwnerWhenUpdatingAndTaskStaysUnchanged() {
        actAs(officeWorker(5));
        Task task = task(1, productionWorker(6), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(1))).willReturn(List.of(owner(1)));

        assertThatThrownBy(() -> service().update(1, new TaskRequestDTO("Nowa", "Nowy", Set.of(1), null, null)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Only the owner can assign a task to the owner");
        assertThat(task.getName()).isEqualTo("Zadanie 1");
        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactly(6);
    }

    @Test
    void employeeWithoutPositionIsTreatedAsNonOwner() {
        actAs(employee(5));
        given(employeeRepository.findAllById(Set.of(1))).willReturn(List.of(owner(1)));

        assertThatThrownBy(() -> service().create(new TaskRequestDTO("A", "B", Set.of(1), null, null)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void officeWorkerEditsChangesStatusAndDeletesTaskOfOtherEmployees() {
        actAs(officeWorker(5));
        // np. utworzone przez właściciela dla pracownika produkcji - właściciela nie ma wśród przypisanych
        Task task = task(1, List.of(productionWorker(6), officeWorker(7)), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(taskRepository.findById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(6))).willReturn(List.of(productionWorker(6)));

        assertThat(service().getById(1).id()).isEqualTo(1);
        TaskResponseDTO updated = service().update(1, new TaskRequestDTO("Nowa", "Nowy", Set.of(6), null, null));
        assertThat(updated.name()).isEqualTo("Nowa");
        assertThat(updated.employees()).extracting(TaskEmployeeDTO::id).containsExactly(6);
        assertThat(service().updateStatus(1, new TaskStatusRequestDTO(DONE)).status()).isEqualTo(DONE);
        service().delete(1);

        verify(taskRepository).delete(task);
    }

    @Test
    void taskWithOwnerAmongAssigneesDoesNotExistForOfficeWorker() {
        actAs(officeWorker(5));
        // właściciel razem z pracownikiem biurowym, który mimo to go nie widzi
        Task task = task(1, List.of(owner(1), officeWorker(5)), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(taskRepository.findById(1)).willReturn(Optional.of(task));

        assertThatThrownBy(() -> service().getById(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 1 not found");
        assertThatThrownBy(() -> service().update(1, new TaskRequestDTO("Nowa", "Nowy", Set.of(5), null, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 1 not found");
        assertThatThrownBy(() -> service().updateStatus(1, new TaskStatusRequestDTO(DONE)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 1 not found");
        assertThatThrownBy(() -> service().delete(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Task with id 1 not found");

        assertThat(task.getName()).isEqualTo("Zadanie 1");
        assertThat(task.getStatus()).isEqualTo(TO_DO);
        assertThat(task.getAssignees()).extracting(Employee::getId).containsExactlyInAnyOrder(1, 5);
        verifyNoInteractions(employeeRepository);
        verify(taskRepository, never()).delete(any(Task.class));
    }

    @Test
    void taskAssignedOnlyToOwnerDoesNotExistForOfficeWorker() {
        actAs(officeWorker(5));
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task(1, owner(1), TO_DO)));

        assertThatThrownBy(() -> service().getById(1)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void ownerSeesEditsAndDeletesTaskAssignedToOwner() {
        Task task = task(1, List.of(owner(1), officeWorker(5)), TO_DO);
        given(taskRepository.findWithDetailsById(1)).willReturn(Optional.of(task));
        given(taskRepository.findById(1)).willReturn(Optional.of(task));
        given(employeeRepository.findAllById(Set.of(1))).willReturn(List.of(owner(1)));

        assertThat(service().getById(1).employees()).extracting(TaskEmployeeDTO::id).containsExactly(1, 5);
        assertThat(service().update(1, new TaskRequestDTO("Nowa", "Nowy", Set.of(1), null, null)).employees())
                .extracting(TaskEmployeeDTO::id).containsExactly(1);
        assertThat(service().updateStatus(1, new TaskStatusRequestDTO(IN_PROGRESS)).status()).isEqualTo(IN_PROGRESS);
        service().delete(1);

        verify(taskRepository).delete(task);
    }

    @Test
    void ownerCanAssignOwner() {
        given(employeeRepository.findAllById(Set.of(1, 6))).willReturn(List.of(owner(1), productionWorker(6)));
        given(taskRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        TaskResponseDTO response = service().create(new TaskRequestDTO("A", "B", Set.of(1, 6), null, null));

        assertThat(response.employees()).extracting(TaskEmployeeDTO::id).containsExactly(1, 6);
    }

    @Test
    void ownerListHasNoOwnerCondition() {
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks(null, null, null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verify(criteria.query, never()).subquery(any(Class.class));
        verify(criteria.cb, never()).not(any());
    }

    @Test
    void officeWorkerListHidesTasksWithOwnerAmongAssignees() {
        actAs(officeWorker(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterTasks("blat", Set.of(TO_DO), null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verifyNoOwnerAssigned(criteria);
        verify(criteria.cb).like(criteria.lower("name"), "%blat%", '\\');
        verify(criteria.path("status")).in(List.of(TO_DO));
    }

    @Test
    void officeWorkerFilteringByOwnerGetsBothConditionsSoNothingMatches() {
        actAs(officeWorker(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        PageResponse<TaskResponseDTO> page = service().filterTasks(null, null, 1, null, null, null, null, null,
                Pageable.ofSize(10));

        assertThat(page.content()).isEmpty();
        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        // EXISTS (właściciel wśród przypisanych) AND NOT EXISTS (właściciel wśród przypisanych) - zawsze fałsz
        verify(criteria.subquery, times(2)).correlate(criteria.root);
        verify(criteria.cb).equal(criteria.path("assignees.id"), 1);
        verify(criteria.cb).equal(criteria.path("assignees.position"), EmployeeRole.OWNER);
        verify(criteria.cb, times(2)).exists(criteria.subquery);
        verify(criteria.cb).not(criteria.exists);
        verify(criteria.root, never()).join(anyString());
    }

    @Test
    void officeWorkerSummaryDoesNotCountTasksWithOwnerInAnyCounter() {
        actAs(officeWorker(5));
        given(taskRepository.count(any(Specification.class))).willReturn(4L, 1L, 2L);

        TaskSummaryResponseDTO summary = service().getSummary(null, null, null, null, null, null, null);

        assertThat(summary).isEqualTo(new TaskSummaryResponseDTO(4, 1, 1, 2));
        ArgumentCaptor<Specification<Task>> specs = ArgumentCaptor.forClass(Specification.class);
        verify(taskRepository, times(3)).count(specs.capture());
        for (Specification<Task> spec : specs.getAllValues()) {
            CriteriaMocks<Task> criteria = new CriteriaMocks<>();
            criteria.apply(spec);
            verifyNoOwnerAssigned(criteria);
        }
    }

    @Test
    void officeWorkerOwnTasksAreNotChangedByOwnerRule() {
        actAs(officeWorker(5));
        given(taskRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterMyTasks(null, null, null, null, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Task> criteria = applyCapturedSpecification();
        verifyAssignedTo(criteria, 5);
        verify(criteria.cb, never()).not(any());
    }

    /** Warunek "pracownik wśród przypisanych": skorelowane EXISTS po złączeniu z przypisanymi, nie JOIN w zapytaniu głównym. */
    private static void verifyAssignedTo(CriteriaMocks<Task> criteria, int employeeId) {
        verify(criteria.subquery).correlate(criteria.root);
        verify(criteria.correlatedRoot).join("assignees");
        verify(criteria.cb).equal(criteria.path("assignees.id"), employeeId);
        verify(criteria.cb).exists(criteria.subquery);
        // bez JOIN w zapytaniu głównym - zadanie z kilkoma przypisanymi nie dubluje wierszy ani licznika
        verify(criteria.root, never()).join(anyString());
        verify(criteria.root, never()).get("assignees");
    }

    /** Warunek "bez właściciela wśród przypisanych": skorelowane NOT EXISTS po złączeniu z przypisanymi. */
    private static void verifyNoOwnerAssigned(CriteriaMocks<Task> criteria) {
        verify(criteria.subquery).correlate(criteria.root);
        verify(criteria.correlatedRoot).join("assignees");
        verify(criteria.cb).equal(criteria.path("assignees.position"), EmployeeRole.OWNER);
        verify(criteria.cb).exists(criteria.subquery);
        verify(criteria.cb).not(criteria.exists);
        verify(criteria.root, never()).join(anyString());
        verify(criteria.root, never()).get("assignees");
    }

    private CriteriaMocks<Task> applyCapturedSpecification() {
        ArgumentCaptor<Specification<Task>> spec = ArgumentCaptor.forClass(Specification.class);
        verify(taskRepository).findAll(spec.capture(), any(Pageable.class));
        CriteriaMocks<Task> criteria = new CriteriaMocks<>();
        criteria.apply(spec.getValue());
        return criteria;
    }

    static Employee employee(int id) {
        return employee(id, "Anna" + id, "Nowak" + id);
    }

    static Employee employee(int id, String firstName, String lastName) {
        Employee employee = new Employee();
        employee.setId(id);
        employee.setFirstName(firstName);
        employee.setLastName(lastName);
        return employee;
    }

    static Employee owner(int id) {
        return employee(id, EmployeeRole.OWNER);
    }

    static Employee officeWorker(int id) {
        return employee(id, EmployeeRole.OFFICE_WORKER);
    }

    static Employee productionWorker(int id) {
        return employee(id, EmployeeRole.PRODUCTION_WORKER);
    }

    private static Employee employee(int id, EmployeeRole position) {
        Employee employee = employee(id);
        employee.setPosition(position);
        return employee;
    }

    private static Project project(int id) {
        Project project = new Project();
        project.setId(id);
        project.setProjectName("Projekt " + id);
        return project;
    }

    private static Task task(int id, Employee employee, TaskStatus status) {
        return task(id, List.of(employee), status);
    }

    private static Task task(int id, List<Employee> employees, TaskStatus status) {
        Task task = new Task();
        task.setId(id);
        task.setName("Zadanie " + id);
        task.setDescription("Opis");
        task.replaceAssignees(employees);
        task.setCreatedAt(Instant.parse("2026-12-01T10:00:00Z"));
        task.setStatus(status);
        task.setCompletedAt(status == DONE ? Instant.parse("2026-12-05T10:00:00Z") : null);
        return task;
    }
}
