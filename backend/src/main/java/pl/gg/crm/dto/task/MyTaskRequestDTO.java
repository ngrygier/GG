package pl.gg.crm.dto.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/**
 * Nowe zadanie w "Moich zadaniach" ({@code POST /api/tasks/my}). Pól pracowników nie ma: przypisanym zostaje
 * zawsze zalogowany pracownik, a ewentualne {@code employeeIds} w body jest ignorowane. Walidacja jak
 * w {@link TaskRequestDTO} (wspólna część - {@link TaskDetailsRequest}).
 *
 * @param projectId powiązany projekt - opcjonalny
 * @param deadline  termin (data i godzina, ISO-8601, np. {@code 2026-12-20T15:00:00Z}) - opcjonalny
 */
public record MyTaskRequestDTO(
        @NotBlank @Size(max = TaskDetailsRequest.MAX_NAME_LENGTH) String name,
        @NotBlank @Size(max = TaskDetailsRequest.MAX_DESCRIPTION_LENGTH) String description,
        Integer projectId,
        Instant deadline
) implements TaskDetailsRequest {
}
