package pl.gg.crm.dto.announcement;

import java.time.Instant;

/**
 * Ogłoszenie w API (lista i szczegóły).
 *
 * @param expired czy termin wygaśnięcia już minął (wygasłe widzi tylko właściciel)
 * @param author  {@code null}, gdy autor został usunięty
 */
public record AnnouncementResponseDTO(
        Integer id,
        String title,
        String content,
        Instant publishedAt,
        Instant expiresAt,
        boolean expired,
        AnnouncementAuthorDTO author
) {
}
