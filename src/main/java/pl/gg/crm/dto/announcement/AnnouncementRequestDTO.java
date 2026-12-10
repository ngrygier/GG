package pl.gg.crm.dto.announcement;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import pl.gg.crm.validation.SupportedInstants;

import java.time.Instant;

/**
 * Dane ogłoszenia przy tworzeniu i edycji. Autora i datę publikacji ustala serwer.
 *
 * @param expiresAt opcjonalna data wygaśnięcia (ISO-8601); musi być późniejsza niż data publikacji
 */
public record AnnouncementRequestDTO(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = AnnouncementRequestDTO.MAX_CONTENT_LENGTH) String content,
        Instant expiresAt
) {

    public static final int MAX_CONTENT_LENGTH = 10000;

    @AssertTrue(message = "expiresAt " + SupportedInstants.MESSAGE)
    public boolean isExpiresAtSupported() {
        return SupportedInstants.isSupported(expiresAt);
    }
}
