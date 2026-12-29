package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.task.MyTaskRequestDTO;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.dto.task.TaskStatusRequestDTO;
import pl.gg.crm.dto.task.TaskSummaryResponseDTO;
import pl.gg.crm.enums.TaskStatus;
import pl.gg.crm.service.TaskService;

import java.net.URI;
import java.time.LocalDate;
import java.util.Set;

/**
 * Zakładka "Zadania". {@code /api/tasks/**} - zarządzanie zadaniami: właściciel widzi wszystkie, pracownik biurowy
 * wszystkie poza tymi, do których przypisano właściciela (dla niego nie istnieją - 404),
 * {@code /api/tasks/my/**} - zadania zalogowanego pracownika. Uprawnienia i widoczność sprawdza {@link TaskService}.
 */
@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    /**
     * Lista z filtrami łączonymi AND, np. {@code ?q=blat&status=TO_DO&status=IN_PROGRESS&employeeId=5&projectId=3
     * &deadlineFrom=2026-12-01&deadlineTo=2026-12-31}. {@code status} można powtórzyć (dowolny z podanych; brak =
     * wszystkie). Daty to całe dni (Europe/Warsaw), granice włącznie.
     */
    @GetMapping
    public PageResponse<TaskResponseDTO> getTasks(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(name = "status", required = false) Set<TaskStatus> statuses,
            @RequestParam(required = false) Integer employeeId,
            @RequestParam(required = false) Integer projectId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineTo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort) {
        Pageable pageable = PageRequests.of(page, size, sort, TaskService.DEFAULT_SORT, TaskService.SORTABLE_FIELDS);
        return taskService.filterTasks(q, statuses, employeeId, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo, pageable);
    }

    /** Liczba wszystkich zadań i zadań w każdym statusie dla tych samych filtrów co lista (bez statusu). */
    @GetMapping("/summary")
    public TaskSummaryResponseDTO getSummary(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) Integer employeeId,
            @RequestParam(required = false) Integer projectId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineTo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo) {
        return taskService.getSummary(q, employeeId, projectId, deadlineFrom, deadlineTo, createdFrom, createdTo);
    }

    @GetMapping("/{id}")
    public TaskResponseDTO getById(@PathVariable Integer id) {
        return taskService.getById(id);
    }

    @PostMapping
    public ResponseEntity<TaskResponseDTO> create(@Valid @RequestBody TaskRequestDTO request) {
        TaskResponseDTO created = taskService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    public TaskResponseDTO update(@PathVariable Integer id, @Valid @RequestBody TaskRequestDTO request) {
        return taskService.update(id, request);
    }

    /** Zmiana statusu na dowolny (właściciel, pracownik biurowy), body: {@code {"status": "IN_PROGRESS"}}. */
    @PatchMapping("/{id}/status")
    public TaskResponseDTO updateStatus(@PathVariable Integer id, @Valid @RequestBody TaskStatusRequestDTO request) {
        return taskService.updateStatus(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        taskService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Zadania zalogowanego pracownika, np. {@code ?status=TO_DO&status=IN_PROGRESS&deadlineTo=2026-12-31}.
     * Pracownika ustala serwer z tokenu - parametru {@code employeeId} tu nie ma.
     */
    @GetMapping("/my")
    public PageResponse<TaskResponseDTO> getMyTasks(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(name = "status", required = false) Set<TaskStatus> statuses,
            @RequestParam(required = false) Integer projectId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate deadlineTo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort) {
        Pageable pageable = PageRequests.of(page, size, sort, TaskService.DEFAULT_SORT, TaskService.SORTABLE_FIELDS);
        return taskService.filterMyTasks(q, statuses, projectId,
                deadlineFrom, deadlineTo, createdFrom, createdTo, pageable);
    }

    /**
     * Nowe zadanie w "Moich zadaniach", przypisane automatycznie do zalogowanego pracownika. Body jak przy
     * {@code POST /api/tasks}, ale bez pracowników ({@code employeeIds} jest ignorowane).
     */
    @PostMapping("/my")
    public ResponseEntity<TaskResponseDTO> createMyTask(@Valid @RequestBody MyTaskRequestDTO request) {
        TaskResponseDTO created = taskService.createMyTask(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/my/{id}")
    public TaskResponseDTO getMyTask(@PathVariable Integer id) {
        return taskService.getMyTaskById(id);
    }

    /** Rozpoczęcie własnego zadania: TO_DO -> IN_PROGRESS (bez body). Zakończone zadanie daje 409. */
    @PatchMapping("/my/{id}/start")
    public TaskResponseDTO startMyTask(@PathVariable Integer id) {
        return taskService.startMyTask(id);
    }

    /** Oznaczenie własnego zadania jako zakończonego (bez body - nie da się nim zmienić niczego innego). */
    @PatchMapping("/my/{id}/complete")
    public TaskResponseDTO completeMyTask(@PathVariable Integer id) {
        return taskService.completeMyTask(id);
    }
}
