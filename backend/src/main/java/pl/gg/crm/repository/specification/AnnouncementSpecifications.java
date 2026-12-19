package pl.gg.crm.repository.specification;

import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Announcement;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Warunki filtrowania ogłoszeń. Łączy je AND {@code AnnouncementService}.
 */
public final class AnnouncementSpecifications {

    private AnnouncementSpecifications() {
    }

    /** Fragment tytułu, bez rozróżniania wielkości liter. */
    public static Specification<Announcement> titleContains(String value) {
        return (root, query, cb) -> LikePatterns.containsIgnoreCase(cb, root.get("title"), value);
    }

    /** Bez terminu wygaśnięcia albo z terminem późniejszym niż {@code now} (zgodnie z {@link Announcement#isExpiredAt}). */
    public static Specification<Announcement> notExpiredAt(Instant now) {
        return (root, query, cb) -> cb.or(
                cb.isNull(root.get("expiresAt")),
                cb.greaterThan(root.get("expiresAt"), now));
    }

    /** Opublikowane tego dnia lub później (dzień w strefie Europe/Warsaw). */
    public static Specification<Announcement> publishedFrom(LocalDate date) {
        return DayRanges.onOrAfter("publishedAt", date);
    }

    /** Opublikowane tego dnia lub wcześniej (włącznie z całym dniem). */
    public static Specification<Announcement> publishedTo(LocalDate date) {
        return DayRanges.onOrBefore("publishedAt", date);
    }

    /** Ogłoszenia autora (porównanie klucza obcego, bez JOIN). Ogłoszenia bez autora nie spełniają warunku. */
    public static Specification<Announcement> authoredBy(Integer authorId) {
        return (root, query, cb) -> cb.equal(root.get("author").get("id"), authorId);
    }
}
