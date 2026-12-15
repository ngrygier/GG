package pl.gg.crm.dto.task;

import jakarta.validation.constraints.NotNull;
import pl.gg.crm.enums.TaskStatus;

/**
 * Zmiana statusu zadania przez właściciela ({@code PATCH /api/tasks/{id}/status}),
 * np. {@code {"status": "IN_PROGRESS"}}. Dowolny status w dowolnym kierunku.
 */
public record TaskStatusRequestDTO(@NotNull TaskStatus status) {
}
