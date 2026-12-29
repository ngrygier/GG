package pl.gg.crm.enums;

/**
 * Status projektu. W bazie zapisywany jako tekst ({@code projects.status}), np. {@code "IN_PRODUCTION"}.
 */
public enum ProjectStatus {

    /** Oczekujący. */
    PENDING,
    /** Do pomiaru. */
    TO_MEASURE,
    /** Produkcja. */
    IN_PRODUCTION,
    /** Do zapłaty. */
    TO_PAY,
    /** Zakończone. */
    COMPLETED
}
