package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.task.TaskDetailsRequest;
import pl.gg.crm.dto.task.TaskEmployeeDTO;
import pl.gg.crm.dto.task.TaskProjectDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.Task;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;

/**
 * Mapowanie zadań na DTO i z powrotem. Pracowników i projekt ustawia serwis (musi je najpierw znaleźć);
 * do odpowiedzi serwis ładuje je razem z zadaniem (pojedyncze zadanie) albo paczkami dla całej strony
 * ({@code @BatchSize} na {@link Task#getAssignees()}), więc mapper nie robi N+1.
 */
@Component
public class TaskMapper {

    /** Kolejność przypisanych w odpowiedzi: nazwisko, imię, id - stabilna niezależnie od kolejności w bazie. */
    static final Comparator<Employee> EMPLOYEE_ORDER = Comparator
            .comparing(Employee::getLastName, Comparator.nullsLast(Comparator.<String>naturalOrder()))
            .thenComparing(Employee::getFirstName, Comparator.nullsLast(Comparator.<String>naturalOrder()))
            .thenComparing(Employee::getId, Comparator.nullsLast(Comparator.<Integer>naturalOrder()));

    /** Pola tekstowe i termin z żądania (bez pracowników, projektu i statusu). */
    public void applyDetails(Task task, TaskDetailsRequest request) {
        task.setName(request.name().trim());
        task.setDescription(request.description().trim());
        task.setDeadline(toDatabasePrecision(request.deadline()));
    }

    public TaskResponseDTO toResponse(Task task) {
        return new TaskResponseDTO(
                task.getId(),
                task.getName(),
                task.getDescription(),
                task.getStatus(),
                task.getCompletedAt(),
                task.getDeadline(),
                task.getCreatedAt(),
                toEmployees(task.getAssignees()),
                toProject(task.getProject()));
    }

    /** PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano. */
    static Instant toDatabasePrecision(Instant value) {
        return value == null ? null : value.truncatedTo(ChronoUnit.MICROS);
    }

    private static List<TaskEmployeeDTO> toEmployees(Collection<Employee> employees) {
        return employees.stream()
                .sorted(EMPLOYEE_ORDER)
                .map(employee -> new TaskEmployeeDTO(employee.getId(), employee.getFirstName(), employee.getLastName()))
                .toList();
    }

    private static TaskProjectDTO toProject(Project project) {
        return project == null ? null : new TaskProjectDTO(project.getId(), project.getProjectName());
    }
}
