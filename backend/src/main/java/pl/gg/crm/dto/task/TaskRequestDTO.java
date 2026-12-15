package pl.gg.crm.dto.task;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import pl.gg.crm.validation.SupportedInstants;

import java.time.Instant;

/**
 * Dane zadania przy tworzeniu ({@code POST}) i edycji ({@code PUT} - pełny stan, bez statusu).
 * Status zmienia osobno {@code PATCH /api/tasks/{id}/status}.
 *
 * @param employeeId przypisany pracownik - wymagany
 * @param projectId  powiązany projekt - opcjonalny
 * @param deadline   termin (data i godzina, ISO-8601, np. {@code 2026-12-20T15:00:00Z}) - opcjonalny
 */
public record TaskRequestDTO(
        @NotBlank @Size(max = 255) String name,
        @NotBlank @Size(max = TaskRequestDTO.MAX_DESCRIPTION_LENGTH) String description,
        @NotNull Integer employeeId,
        Integer projectId,
        Instant deadline
) {

    public static final int MAX_DESCRIPTION_LENGTH = 5000;

    @AssertTrue(message = "deadline " + SupportedInstants.MESSAGE)
    public boolean isDeadlineSupported() {
        return SupportedInstants.isSupported(deadline);
    }
}
