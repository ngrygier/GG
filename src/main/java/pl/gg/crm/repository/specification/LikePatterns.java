package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;

import java.util.Locale;

/**
 * Wyszukiwanie fragmentu tekstu bez rozróżniania wielkości liter: {@code lower(pole) like %wartość%}
 * z escapowaniem {@code % _ \} wpisanych przez użytkownika.
 */
final class LikePatterns {

    static final char ESCAPE = '\\';

    private LikePatterns() {
    }

    static Predicate containsIgnoreCase(CriteriaBuilder cb, Expression<String> field, String value) {
        return cb.like(cb.lower(field), toContainsPattern(value), ESCAPE);
    }

    static String toContainsPattern(String value) {
        return "%" + escapeLike(value.trim().toLowerCase(Locale.ROOT)) + "%";
    }

    static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
