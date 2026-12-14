package pl.gg.crm.service;

import pl.gg.crm.exception.InvalidRequestException;

import java.time.LocalDate;

/**
 * Walidacja zakresów dat z parametrów list (np. {@code deadlineFrom} / {@code deadlineTo}) - te same reguły co dla
 * {@code createdFrom} / {@code createdTo} klientów: daty w zakresie {@link #MIN_DATE}..{@link #MAX_DATE},
 * początek nie później niż koniec. Błąd daje {@link InvalidRequestException} (400).
 */
final class DayRangeValidation {

    static final LocalDate MIN_DATE = LocalDate.of(1900, 1, 1);
    static final LocalDate MAX_DATE = LocalDate.of(9999, 12, 31);

    private DayRangeValidation() {
    }

    /** Puste granice są pomijane. */
    static void validate(String fromName, LocalDate from, String toName, LocalDate to) {
        if (!isSupported(from) || !isSupported(to)) {
            throw new InvalidRequestException(
                    fromName + " and " + toName + " must be between " + MIN_DATE + " and " + MAX_DATE);
        }
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException(fromName + " must not be after " + toName);
        }
    }

    private static boolean isSupported(LocalDate date) {
        return date == null || (!date.isBefore(MIN_DATE) && !date.isAfter(MAX_DATE));
    }
}
