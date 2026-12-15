package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.task.TaskEmployeeDTO;
import pl.gg.crm.dto.task.TaskProjectDTO;
import pl.gg.crm.dto.task.TaskRequestDTO;
import pl.gg.crm.dto.task.TaskResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.Task;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Mapowanie zadań na DTO i z powrotem. Pracownika i projekt ustawia serwis (musi je najpierw znaleźć);
 * do odpowiedzi serwis ładuje je razem z zadaniem, więc mapper nie wywołuje dodatkowych zapytań.
 */
@Component
public class TaskMapper {

    /** Pola tekstowe i termin z żądania (bez pracownika, projektu i statusu). */
    public void applyDetails(Task task, TaskRequestDTO request) {
        task.setName(request.name().trim());
        task.setDescription(request.description().trim());
        task.setDeadline(toDatabasePrecision(request.deadline()));
    }

    public TaskResponseDTO toResponse(Task task) {
        return new TaskResponseDTO(
                task.getId(),
                task.getName(),
                task.getDescription(),
                task.getCompleted(),
                task.getCompletedAt(),
                task.getDeadline(),
                task.getCreatedAt(),
                toEmployee(task.getAssignedTo()),
                toProject(task.getProject()));
    }

    /** PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano. */
    static Instant toDatabasePrecision(Instant value) {
        return value == null ? null : value.truncatedTo(ChronoUnit.MICROS);
    }

    private static TaskEmployeeDTO toEmployee(Employee employee) {
        return employee == null ? null
                : new TaskEmployeeDTO(employee.getId(), employee.getFirstName(), employee.getLastName());
    }

    private static TaskProjectDTO toProject(Project project) {
        return project == null ? null : new TaskProjectDTO(project.getId(), project.getProjectName());
    }
}
