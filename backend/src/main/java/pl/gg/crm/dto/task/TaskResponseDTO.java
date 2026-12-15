package pl.gg.crm.dto.task;

import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;

/**
 * Zadanie w API (lista i szczegóły).
 *
 * @param status      TO_DO / IN_PROGRESS / DONE
 * @param completedAt kiedy zadanie zakończono; {@code null}, gdy status nie jest DONE
 * @param employee    {@code null} tylko wtedy, gdy przypisany pracownik został usunięty
 * @param project     {@code null}, gdy zadanie nie jest związane z projektem
 */
public record TaskResponseDTO(
        Integer id,
        String name,
        String description,
        TaskStatus status,
        Instant completedAt,
        Instant deadline,
        Instant createdAt,
        TaskEmployeeDTO employee,
        TaskProjectDTO project
) {
}
