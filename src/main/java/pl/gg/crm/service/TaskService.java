package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.dto.task.TaskStatusRequestDTO;
import pl.gg.crm.dto.task.TaskSummaryResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.Task;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.TaskMapper;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.TaskRepository;
import pl.gg.crm.repository.specification.TaskSpecifications;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Zakładka "Zadania". Dwa rodzaje dostępu:
 * <ul>
 *     <li>właściciel ({@code TASK_VIEW_ALL}, {@code TASK_CREATE}, {@code TASK_UPDATE}, {@code TASK_DELETE}) -
 *         wszystkie zadania, pełne zarządzanie,</li>
 *     <li>pracownik ({@code TASK_READ}, {@code TASK_COMPLETE}) - wyłącznie zadania przypisane do siebie.
 *         Pracownika ustala serwer z tokenu, więc nie da się podać cudzego; cudze zadanie daje 404,
 *         jakby nie istniało.</li>
 * </ul>
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TaskService {

    static final String RESOURCE = "Task";

    /** Najbliższe terminy pierwsze (zadania bez terminu na końcu), {@code id} dla stabilnej kolejności. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.ASC, "deadline").and(Sort.by("id"));

    /** Pola, po których można sortować listę ({@code sort}). */
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "name", "deadline", "createdAt", "completed");

    private final TaskRepository taskRepository;
    private final EmployeeRepository employeeRepository;
    private final TaskMapper taskMapper;
    private final CurrentEmployeeResolver currentEmployeeResolver;

    // ------------------------------------------------------------------------------------------------------------
    // Właściciel
    // ------------------------------------------------------------------------------------------------------------

    /**
     * Wszystkie zadania z opcjonalnymi filtrami łączonymi AND: {@code q} - fragment nazwy, {@code completed} -
     * status, {@code employeeId} - przypisany pracownik (widok "wszystkie zadania pracownika"), {@code projectId} -
     * projekt, {@code deadlineFrom} / {@code deadlineTo} i {@code createdFrom} / {@code createdTo} - zakresy dat
     * (całe dni w strefie Europe/Warsaw, obie granice włącznie). Gdy podano granicę terminu, zadania bez terminu
     * są pomijane. Niepoprawny zakres dat daje {@link pl.gg.crm.exception.InvalidRequestException} (400).
     */
    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public PageResponse<TaskResponseDTO> filterTasks(String q, Boolean completed, Integer employeeId, Integer projectId,
                                                     LocalDate deadlineFrom, LocalDate deadlineTo,
                                                     LocalDate createdFrom, LocalDate createdTo,
                                                     @NotNull Pageable pageable) {
        Specification<Task> spec = filter(q, completed, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo);
        return PageResponse.from(taskRepository.findAll(spec, pageable), taskMapper::toResponse);
    }

    /** Liczba zadań dla tych samych filtrów co lista, ale bez statusu - podsumowanie pokazuje oba statusy. */
    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public TaskSummaryResponseDTO getSummary(String q, Integer employeeId, Integer projectId,
                                             LocalDate deadlineFrom, LocalDate deadlineTo,
                                             LocalDate createdFrom, LocalDate createdTo) {
        Specification<Task> spec = filter(q, null, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo);
        long total = taskRepository.count(spec);
        long done = taskRepository.count(spec.and(TaskSpecifications.hasCompleted(true)));
        return new TaskSummaryResponseDTO(total, total - done, done);
    }

    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public TaskResponseDTO getById(Integer id) {
        return taskMapper.toResponse(getWithDetails(id));
    }

    @PreAuthorize("hasAuthority('TASK_CREATE')")
    @Transactional
    public TaskResponseDTO create(@NotNull @Valid TaskRequestDTO request) {
        Task task = new Task();
        applyRequest(task, request);
        task.setCompleted(false);
        task.setCreatedAt(now());
        return taskMapper.toResponse(taskRepository.save(task));
    }

    /** Pełna edycja: nazwa, opis, pracownik, projekt i termin. Status zostaje bez zmian. */
    @PreAuthorize("hasAuthority('TASK_UPDATE')")
    @Transactional
    public TaskResponseDTO update(Integer id, @NotNull @Valid TaskRequestDTO request) {
        Task task = getWithDetails(id);
        applyRequest(task, request);
        return taskMapper.toResponse(task);
    }

    /** Zmiana statusu dowolnego zadania w obie strony (TODO / DONE). */
    @PreAuthorize("hasAuthority('TASK_UPDATE')")
    @Transactional
    public TaskResponseDTO updateStatus(Integer id, @NotNull @Valid TaskStatusRequestDTO request) {
        Task task = getWithDetails(id);
        task.changeStatus(request.completed(), now());
        return taskMapper.toResponse(task);
    }

    /** Zwykłe usunięcie - nic nie odwołuje się do zadań kluczem obcym. */
    @PreAuthorize("hasAuthority('TASK_DELETE')")
    @Transactional
    public void delete(Integer id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
        taskRepository.delete(task);
    }

    // ------------------------------------------------------------------------------------------------------------
    // Pracownik - tylko własne zadania
    // ------------------------------------------------------------------------------------------------------------

    /**
     * Zadania zalogowanego pracownika z opcjonalnymi filtrami jak w {@link #filterTasks} (bez pracownika -
     * zawsze ten z tokenu): {@code q}, {@code completed}, {@code projectId} i zakresy dat.
     */
    @PreAuthorize("hasAuthority('TASK_READ')")
    public PageResponse<TaskResponseDTO> filterMyTasks(String q, Boolean completed, Integer projectId,
                                                       LocalDate deadlineFrom, LocalDate deadlineTo,
                                                       LocalDate createdFrom, LocalDate createdTo,
                                                       @NotNull Pageable pageable) {
        Integer employeeId = currentEmployeeResolver.currentEmployee().getId();
        Specification<Task> spec = filter(q, completed, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo);
        return PageResponse.from(taskRepository.findAll(spec, pageable), taskMapper::toResponse);
    }

    @PreAuthorize("hasAuthority('TASK_READ')")
    public TaskResponseDTO getMyTaskById(Integer id) {
        return taskMapper.toResponse(getMyTask(id));
    }

    /**
     * Oznacza własne zadanie jako zakończone. Działa tylko w jedną stronę (bez ponownego otwierania) i nie zmienia
     * innych pól. Ponowne wywołanie dla zakończonego zadania niczego nie zmienia.
     */
    @PreAuthorize("hasAuthority('TASK_COMPLETE')")
    @Transactional
    public TaskResponseDTO completeMyTask(Integer id) {
        Task task = getMyTask(id);
        task.changeStatus(true, now());
        return taskMapper.toResponse(task);
    }

    // ------------------------------------------------------------------------------------------------------------

    private void applyRequest(Task task, TaskRequestDTO request) {
        taskMapper.applyDetails(task, request);
        task.setAssignedTo(findEmployee(request.employeeId()));
        task.setProject(request.projectId() == null ? null : findProject(request.projectId()));
    }

    private Task getWithDetails(Integer id) {
        return taskRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    /** Zadanie zalogowanego pracownika; cudze daje ten sam 404 co nieistniejące. */
    private Task getMyTask(Integer id) {
        Integer employeeId = currentEmployeeResolver.currentEmployee().getId();
        return taskRepository.findWithDetailsByIdAndAssignedTo_Id(id, employeeId)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    private Employee findEmployee(Integer id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private Project findProject(Integer id) {
        return taskRepository.findProjectById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    private static Specification<Task> filter(String q, Boolean completed, Integer employeeId, Integer projectId,
                                              LocalDate deadlineFrom, LocalDate deadlineTo,
                                              LocalDate createdFrom, LocalDate createdTo) {
        DayRangeValidation.validate("deadlineFrom", deadlineFrom, "deadlineTo", deadlineTo);
        DayRangeValidation.validate("createdFrom", createdFrom, "createdTo", createdTo);
        List<Specification<Task>> specs = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            specs.add(TaskSpecifications.nameContains(q));
        }
        if (completed != null) {
            specs.add(TaskSpecifications.hasCompleted(completed));
        }
        if (employeeId != null) {
            specs.add(TaskSpecifications.assignedTo(employeeId));
        }
        if (projectId != null) {
            specs.add(TaskSpecifications.inProject(projectId));
        }
        if (deadlineFrom != null) {
            specs.add(TaskSpecifications.deadlineFrom(deadlineFrom));
        }
        if (deadlineTo != null) {
            specs.add(TaskSpecifications.deadlineTo(deadlineTo));
        }
        if (createdFrom != null) {
            specs.add(TaskSpecifications.createdFrom(createdFrom));
        }
        if (createdTo != null) {
            specs.add(TaskSpecifications.createdTo(createdTo));
        }
        return Specification.allOf(specs);
    }

    /** PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano. */
    private static Instant now() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
