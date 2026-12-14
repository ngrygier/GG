package pl.gg.crm.repository.specification;

import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Filtry "od dnia" / "do dnia" na kolumnach typu {@link Instant}. Daty to całe dni w strefie {@link #ZONE},
 * obie granice włącznie: {@code pole >= początek(od)} i {@code pole < początek(do + 1 dzień)}.
 * Wiersze z NULL w filtrowanej kolumnie nie spełniają żadnej z granic (zwykłe porównanie w SQL).
 */
final class DayRanges {

    /** Strefa, w której interpretujemy daty z parametrów. */
    static final ZoneId ZONE = ZoneId.of("Europe/Warsaw");

    private DayRanges() {
    }

    /** Wartość tego dnia lub później. */
    static <T> Specification<T> onOrAfter(String attribute, LocalDate date) {
        Instant from = startOfDay(date);
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.<Instant>get(attribute), from);
    }

    /** Wartość tego dnia lub wcześniej. */
    static <T> Specification<T> onOrBefore(String attribute, LocalDate date) {
        Instant toExclusive = startOfDay(date.plusDays(1));
        return (root, query, cb) -> cb.lessThan(root.<Instant>get(attribute), toExclusive);
    }

    static Instant startOfDay(LocalDate date) {
        return date.atStartOfDay(ZONE).toInstant();
    }
}
