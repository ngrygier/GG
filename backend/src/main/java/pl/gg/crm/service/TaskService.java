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
import pl.gg.crm.dto.task.MyTaskRequestDTO;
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
import pl.gg.crm.repository.specification.TaskSpecifications;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * Zakładka "Zadania". Rodzaje dostępu:
 * <ul>
 *     <li>zarządzanie ({@code TASK_VIEW_ALL}, {@code TASK_CREATE}, {@code TASK_UPDATE}, {@code TASK_DELETE}) -
 *         właściciel i pracownik biurowy. Właściciel widzi i zarządza wszystkimi zadaniami. Pozostali (pracownik
 *         biurowy) nie mogą przypisać zadania właścicielowi (400), a zadania, wśród których przypisanych jest
 *         właściciel, są przed nimi całkowicie ukryte: nie ma ich na liście ani w podsumowaniu, a odczyt, edycja,
 *         zmiana statusu i usunięcie dają 404, jakby nie istniały. Pozostałe zadania, także utworzone przez
 *         właściciela, mogą zarządzać w pełni,</li>
 *     <li>własne zadania ({@code TASK_READ}, {@code TASK_COMPLETE}) - każdy pracownik, wyłącznie zadania, wśród
 *         których przypisanych jest on sam. Pracownika ustala serwer z tokenu, więc nie da się podać cudzego;
 *         cudze zadanie daje 404, jakby nie istniało.</li>
 * </ul>
 * Owner i pracownik biurowy ({@code TASK_CREATE_OWN}) mogą też dodać zadanie w "Moich zadaniach" - przypisane
 * wyłącznie do siebie.
 *
 * <p>"Właściciel" to pracownik ze stanowiskiem {@link EmployeeRole#OWNER} ({@code Employee.position}) - zarówno
 * zalogowany, jak i przypisany do zadania.
 *
 * <p>Zadanie może mieć wielu przypisanych, ale status jest wspólny: gdy jeden z nich je rozpocznie albo zakończy,
 * zmienia się dla wszystkich.
 *
 * <p>Statusy: TO_DO -> IN_PROGRESS -> DONE. Właściciel ustawia dowolny status w dowolnym kierunku; pracownik może
 * tylko iść naprzód (rozpocząć albo zakończyć własne zadanie), nigdy nie cofa statusu.
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TaskService {

    static final String RESOURCE = "Task";

    /** Najbliższe terminy pierwsze (zadania bez terminu na końcu), {@code id} dla stabilnej kolejności. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.ASC, "deadline").and(Sort.by("id"));

    /**
     * Pola, po których można sortować listę ({@code sort}). {@code status} sortuje się alfabetycznie po nazwie
     * (DONE, IN_PROGRESS, TO_DO), nie w kolejności pracy.
     */
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "name", "deadline", "createdAt", "status");

    private final TaskRepository taskRepository;
    private final EmployeeRepository employeeRepository;
    private final TaskMapper taskMapper;
    private final CurrentEmployeeResolver currentEmployeeResolver;

    // ------------------------------------------------------------------------------------------------------------
    // Zarządzanie (właściciel i pracownik biurowy)
    // ------------------------------------------------------------------------------------------------------------

    /**
     * Wszystkie widoczne zadania (dla pracownika biurowego bez zadań właściciela) z opcjonalnymi filtrami
     * łączonymi AND: {@code q} - fragment nazwy, {@code statuses} - dowolny z podanych statusów ({@code null} lub
     * pusty = wszystkie), {@code employeeId} - pracownik wśród przypisanych (widok "wszystkie zadania pracownika";
     * dla pracownika biurowego i id właściciela zawsze pusty), {@code projectId} - projekt, {@code deadlineFrom} /
     * {@code deadlineTo} i {@code createdFrom} / {@code createdTo} - zakresy dat (całe dni w strefie Europe/Warsaw,
     * obie granice włącznie). Gdy podano granicę terminu, zadania bez terminu są pomijane. Niepoprawny zakres dat
     * daje {@link pl.gg.crm.exception.InvalidRequestException} (400).
     */
    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public PageResponse<TaskResponseDTO> filterTasks(String q, Collection<TaskStatus> statuses, Integer employeeId,
                                                     Integer projectId,
                                                     LocalDate deadlineFrom, LocalDate deadlineTo,
                                                     LocalDate createdFrom, LocalDate createdTo,
                                                     @NotNull Pageable pageable) {
        Specification<Task> spec = visibleToCurrentEmployee(filter(q, statuses, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo));
        return PageResponse.from(taskRepository.findAll(spec, pageable), taskMapper::toResponse);
    }

    /**
     * Liczba zadań dla tych samych filtrów co lista, ale bez statusu - podsumowanie pokazuje wszystkie statusy.
     * Ukryte zadania właściciela nie liczą się w żadnym liczniku.
     */
    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public TaskSummaryResponseDTO getSummary(String q, Integer employeeId, Integer projectId,
                                             LocalDate deadlineFrom, LocalDate deadlineTo,
                                             LocalDate createdFrom, LocalDate createdTo) {
        Specification<Task> spec = visibleToCurrentEmployee(filter(q, null, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo));
        long total = taskRepository.count(spec);
        long inProgress = taskRepository.count(spec.and(hasStatus(TaskStatus.IN_PROGRESS)));
        long done = taskRepository.count(spec.and(hasStatus(TaskStatus.DONE)));
        return new TaskSummaryResponseDTO(total, total - inProgress - done, inProgress, done);
    }

    @PreAuthorize("hasAuthority('TASK_VIEW_ALL')")
    public TaskResponseDTO getById(Integer id) {
        return taskMapper.toResponse(getVisible(id, currentIsOwner()));
    }

    /** Nowe zadanie w statusie TO_DO. Tylko właściciel może przypisać właściciela (pozostali dostają 400). */
    @PreAuthorize("hasAuthority('TASK_CREATE')")
    @Transactional
    public TaskResponseDTO create(@NotNull @Valid TaskRequestDTO request) {
        Task task = new Task();
        applyRequest(task, request, currentIsOwner());
        task.setStatus(TaskStatus.TO_DO);
        task.setCreatedAt(now());
        return taskMapper.toResponse(taskRepository.save(task));
    }

    /**
     * Pełna edycja: nazwa, opis, przypisani pracownicy (cały zbiór zastępowany nowym), projekt i termin.
     * Status zostaje bez zmian. Tylko właściciel może przypisać właściciela (pozostali dostają 400).
     */
    @PreAuthorize("hasAuthority('TASK_UPDATE')")
    @Transactional
    public TaskResponseDTO update(Integer id, @NotNull @Valid TaskRequestDTO request) {
        boolean owner = currentIsOwner();
        Task task = getVisible(id, owner);
        applyRequest(task, request, owner);
        return taskMapper.toResponse(task);
    }

    /** Zmiana statusu dowolnego widocznego zadania na dowolny (TO_DO / IN_PROGRESS / DONE), także wstecz. */
    @PreAuthorize("hasAuthority('TASK_UPDATE')")
    @Transactional
    public TaskResponseDTO updateStatus(Integer id, @NotNull @Valid TaskStatusRequestDTO request) {
        Task task = getVisible(id, currentIsOwner());
        task.changeStatus(request.status(), now());
        return taskMapper.toResponse(task);
    }

    /** Zwykłe usunięcie - nic nie odwołuje się do zadań kluczem obcym. */
    @PreAuthorize("hasAuthority('TASK_DELETE')")
    @Transactional
    public void delete(Integer id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
        requireVisible(task, id, currentIsOwner());
        taskRepository.delete(task);
    }

    // ------------------------------------------------------------------------------------------------------------
    // Pracownik - tylko własne zadania
    // ------------------------------------------------------------------------------------------------------------

    /**
     * Zadania zalogowanego pracownika z opcjonalnymi filtrami jak w {@link #filterTasks} (bez pracownika -
     * zawsze ten z tokenu): {@code q}, {@code statuses}, {@code projectId} i zakresy dat.
     */
    @PreAuthorize("hasAuthority('TASK_READ')")
    public PageResponse<TaskResponseDTO> filterMyTasks(String q, Collection<TaskStatus> statuses, Integer projectId,
                                                       LocalDate deadlineFrom, LocalDate deadlineTo,
                                                       LocalDate createdFrom, LocalDate createdTo,
                                                       @NotNull Pageable pageable) {
        Integer employeeId = currentEmployeeResolver.currentEmployee().getId();
        Specification<Task> spec = filter(q, statuses, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo);
        return PageResponse.from(taskRepository.findAll(spec, pageable), taskMapper::toResponse);
    }

    @PreAuthorize("hasAuthority('TASK_READ')")
    public TaskResponseDTO getMyTaskById(Integer id) {
        return taskMapper.toResponse(getMyTask(id));
    }

    /**
     * Nowe zadanie w "Moich zadaniach": przypisanym jest wyłącznie zalogowany pracownik (z tokenu, nie z body),
     * status TO_DO. Projekt jak przy {@link #create} - nieistniejący daje 404.
     */
    @PreAuthorize("hasAuthority('TASK_CREATE_OWN')")
    @Transactional
    public TaskResponseDTO createMyTask(@NotNull @Valid MyTaskRequestDTO request) {
        Task task = new Task();
        taskMapper.applyDetails(task, request);
        task.replaceAssignees(List.of(currentEmployeeResolver.currentEmployee()));
        task.setProject(findProjectOrNull(request.projectId()));
        task.setStatus(TaskStatus.TO_DO);
        task.setCreatedAt(now());
        return taskMapper.toResponse(taskRepository.save(task));
    }

    /**
     * Rozpoczyna własne zadanie (TO_DO -> IN_PROGRESS) i nie zmienia innych pól. Ponowne wywołanie dla zadania
     * w trakcie niczego nie zmienia; zakończonego zadania nie da się w ten sposób cofnąć
     * ({@link BusinessRuleViolationException}, 409).
     */
    @PreAuthorize("hasAuthority('TASK_COMPLETE')")
    @Transactional
    public TaskResponseDTO startMyTask(Integer id) {
        Task task = getMyTask(id);
        if (task.getStatus() == TaskStatus.DONE) {
            throw new BusinessRuleViolationException("Task " + id + " is already done and cannot be started again");
        }
        task.changeStatus(TaskStatus.IN_PROGRESS, now());
        return taskMapper.toResponse(task);
    }

    /**
     * Oznacza własne zadanie (TO_DO albo IN_PROGRESS) jako zakończone. Działa tylko w jedną stronę (bez ponownego
     * otwierania) i nie zmienia innych pól. Ponowne wywołanie dla zakończonego zadania niczego nie zmienia.
     */
    @PreAuthorize("hasAuthority('TASK_COMPLETE')")
    @Transactional
    public TaskResponseDTO completeMyTask(Integer id) {
        Task task = getMyTask(id);
        task.changeStatus(TaskStatus.DONE, now());
        return taskMapper.toResponse(task);
    }

    // ------------------------------------------------------------------------------------------------------------

    /**
     * Przypisanych sprawdza przed zmianą czegokolwiek w zadaniu. {@code owner} - czy zalogowany jest właścicielem;
     * jeśli nie, przypisanie właściciela daje {@link InvalidRequestException} (400).
     */
    private void applyRequest(Task task, TaskRequestDTO request, boolean owner) {
        List<Employee> assignees = findEmployees(request.employeeIds());
        if (!owner && assignees.stream().anyMatch(TaskService::isOwner)) {
            throw new InvalidRequestException("Only the owner can assign a task to the owner");
        }
        taskMapper.applyDetails(task, request);
        task.replaceAssignees(assignees);
        task.setProject(findProjectOrNull(request.projectId()));
    }

    /** Zadanie z przypisanymi i projektem; ukryte przed zalogowanym daje ten sam 404 co nieistniejące. */
    private Task getVisible(Integer id, boolean owner) {
        Task task = taskRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
        requireVisible(task, id, owner);
        return task;
    }

    /** Zadanie z właścicielem wśród przypisanych istnieje tylko dla właściciela; pozostali dostają 404. */
    private static void requireVisible(Task task, Integer id, boolean owner) {
        if (!owner && task.getAssignees().stream().anyMatch(TaskService::isOwner)) {
            throw new ResourceNotFoundException(RESOURCE, id);
        }
    }

    /** Lista i podsumowanie: pracownik niebędący właścicielem nie widzi zadań, do których przypisano właściciela. */
    private Specification<Task> visibleToCurrentEmployee(Specification<Task> spec) {
        return currentIsOwner() ? spec : spec.and(TaskSpecifications.noOwnerAssigned());
    }

    /** Czy zalogowany jest właścicielem. Fail-closed: pracownik bez stanowiska podlega ograniczeniom. */
    private boolean currentIsOwner() {
        return isOwner(currentEmployeeResolver.currentEmployee());
    }

    private static boolean isOwner(Employee employee) {
        return employee.getPosition() == EmployeeRole.OWNER;
    }

    /** Zadanie zalogowanego pracownika; cudze daje ten sam 404 co nieistniejące. */
    private Task getMyTask(Integer id) {
        Integer employeeId = currentEmployeeResolver.currentEmployee().getId();
        return taskRepository.findWithDetailsByIdAndAssignee(id, employeeId)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    /** Wszyscy wskazani pracownicy jednym zapytaniem; brak któregokolwiek daje 404 z najmniejszym brakującym id. */
    private List<Employee> findEmployees(Collection<Integer> ids) {
        Set<Integer> requested = new TreeSet<>(ids);
        List<Employee> employees = employeeRepository.findAllById(requested);
        Set<Integer> found = employees.stream().map(Employee::getId).collect(Collectors.toSet());
        requested.stream()
                .filter(id -> !found.contains(id))
                .findFirst()
                .ifPresent(id -> {
                    throw new ResourceNotFoundException("Employee", id);
                });
        return employees;
    }

    /** Projekt jest opcjonalny: {@code null} daje {@code null}, nieistniejący - 404. */
    private Project findProjectOrNull(Integer id) {
        if (id == null) {
            return null;
        }
        return taskRepository.findProjectById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    private static Specification<Task> filter(String q, Collection<TaskStatus> statuses, Integer employeeId,
                                              Integer projectId,
                                              LocalDate deadlineFrom, LocalDate deadlineTo,
                                              LocalDate createdFrom, LocalDate createdTo) {
        DayRangeValidation.validate("deadlineFrom", deadlineFrom, "deadlineTo", deadlineTo);
        DayRangeValidation.validate("createdFrom", createdFrom, "createdTo", createdTo);
        List<Specification<Task>> specs = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            specs.add(TaskSpecifications.nameContains(q));
        }
        List<TaskStatus> requestedStatuses = statuses == null ? List.of()
                : statuses.stream().filter(Objects::nonNull).distinct().toList();
        if (!requestedStatuses.isEmpty()) {
            specs.add(TaskSpecifications.hasStatusIn(requestedStatuses));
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

    private static Specification<Task> hasStatus(TaskStatus status) {
        return TaskSpecifications.hasStatusIn(List.of(status));
    }

    /** PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano. */
    private static Instant now() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
