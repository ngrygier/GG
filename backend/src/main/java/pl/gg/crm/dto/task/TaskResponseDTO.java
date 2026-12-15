package pl.gg.crm.dto.task;

import java.time.Instant;

/**
 * Zadanie w API (lista i szczegóły).
 *
 * @param completed   {@code false} = TODO, {@code true} = DONE
 * @param completedAt kiedy zadanie zakończono; {@code null} dla TODO
 * @param employee    {@code null} tylko wtedy, gdy przypisany pracownik został usunięty
 * @param project     {@code null}, gdy zadanie nie jest związane z projektem
 */
public record TaskResponseDTO(
        Integer id,
        String name,
        String description,
        Boolean completed,
        Instant completedAt,
        Instant deadline,
        Instant createdAt,
        TaskEmployeeDTO employee,
        TaskProjectDTO project
) {
}
