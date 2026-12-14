package pl.gg.crm.validation;

import java.time.Instant;

/**
 * Zakres dat i godzin, który przyjmujemy z API. Chroni przed wartościami, których PostgreSQL nie zapisze
 * (np. {@code +999999-01-01T00:00:00Z}) - zamiast błędu 500 klient dostaje 400.
 */
public final class SupportedInstants {

    public static final Instant MIN = Instant.parse("1900-01-01T00:00:00Z");
    public static final Instant MAX = Instant.parse("9999-12-31T23:59:59Z");
    public static final String MESSAGE = "must be between 1900-01-01T00:00:00Z and 9999-12-31T23:59:59Z";

    private SupportedInstants() {
    }

    /** {@code null} jest poprawne - pola z datą są opcjonalne. */
    public static boolean isSupported(Instant value) {
        return value == null || (!value.isBefore(MIN) && !value.isAfter(MAX));
    }
}
