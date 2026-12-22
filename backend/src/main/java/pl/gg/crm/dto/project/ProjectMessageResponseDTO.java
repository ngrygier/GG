package pl.gg.crm.dto.project;

import java.time.Instant;

/**
 * Wiadomość na czacie projektu.
 *
 * @param author {@code null}, gdy autor został usunięty
 */
public record ProjectMessageResponseDTO(
        Integer id,
        String content,
        Instant createdAt,
        ProjectMessageAuthorDTO author
) {
}
