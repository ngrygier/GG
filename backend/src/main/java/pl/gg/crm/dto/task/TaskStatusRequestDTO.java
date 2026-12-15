package pl.gg.crm.dto.task;

import jakarta.validation.constraints.NotNull;

/**
 * Zmiana statusu zadania przez właściciela ({@code PATCH /api/tasks/{id}/status}): {@code false} = TODO, {@code true} = DONE.
 */
public record TaskStatusRequestDTO(@NotNull Boolean completed) {
}
