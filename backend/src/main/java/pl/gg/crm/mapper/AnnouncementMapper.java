package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.announcement.AnnouncementAuthorDTO;
import pl.gg.crm.dto.announcement.AnnouncementRequestDTO;
import pl.gg.crm.dto.announcement.AnnouncementResponseDTO;
import pl.gg.crm.entity.Announcement;
import pl.gg.crm.entity.Employee;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Mapowanie ogłoszeń na DTO i z powrotem. Autora i datę publikacji ustawia serwis.
 */
@Component
public class AnnouncementMapper {

    public void applyDetails(Announcement announcement, AnnouncementRequestDTO request) {
        announcement.setTitle(request.title().trim());
        announcement.setContent(request.content().trim());
        // PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano.
        announcement.setExpiresAt(request.expiresAt() == null ? null : request.expiresAt().truncatedTo(ChronoUnit.MICROS));
    }

    /** @param now chwila, względem której liczymy {@code expired} */
    public AnnouncementResponseDTO toResponse(Announcement announcement, Instant now) {
        return new AnnouncementResponseDTO(
                announcement.getId(),
                announcement.getTitle(),
                announcement.getContent(),
                announcement.getPublishedAt(),
                announcement.getExpiresAt(),
                announcement.isExpiredAt(now),
                toAuthor(announcement.getAuthor()));
    }

    private static AnnouncementAuthorDTO toAuthor(Employee author) {
        return author == null ? null
                : new AnnouncementAuthorDTO(author.getId(), author.getFirstName(), author.getLastName());
    }
}
