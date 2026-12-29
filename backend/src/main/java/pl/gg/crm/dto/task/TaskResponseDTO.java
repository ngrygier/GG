package pl.gg.crm.dto.task;

import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.List;

/**
 * Zadanie w API (lista i szczegóły).
 *
 * @param status      TO_DO / IN_PROGRESS / DONE
 * @param completedAt kiedy zadanie zakończono; {@code null}, gdy status nie jest DONE
 * @param employees   przypisani pracownicy posortowani po nazwisku, imieniu i id; pusta lista tylko wtedy, gdy
 *                    wszyscy przypisani zostali usunięci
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
        List<TaskEmployeeDTO> employees,
        TaskProjectDTO project
) {
}
