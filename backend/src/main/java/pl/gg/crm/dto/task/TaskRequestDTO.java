package pl.gg.crm.dto.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;

/**
 * Dane zadania przy tworzeniu ({@code POST}) i edycji ({@code PUT} - pełny stan, bez statusu).
 * Status zmienia osobno {@code PATCH /api/tasks/{id}/status}. Walidacja terminu - {@link TaskDetailsRequest}.
 *
 * @param employeeIds przypisani pracownicy - co najmniej jeden, każdy musi istnieć (inaczej 404). Przy edycji
 *                    zastępuje cały dotychczasowy zbiór przypisanych; powtórzone id liczą się raz
 * @param projectId   powiązany projekt - opcjonalny
 * @param deadline    termin (data i godzina, ISO-8601, np. {@code 2026-12-20T15:00:00Z}) - opcjonalny
 */
public record TaskRequestDTO(
        @NotBlank @Size(max = TaskDetailsRequest.MAX_NAME_LENGTH) String name,
        @NotBlank @Size(max = TaskDetailsRequest.MAX_DESCRIPTION_LENGTH) String description,
        @NotEmpty Set<@NotNull Integer> employeeIds,
        Integer projectId,
        Instant deadline
) implements TaskDetailsRequest {
}
