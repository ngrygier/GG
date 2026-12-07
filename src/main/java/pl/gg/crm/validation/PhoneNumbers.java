package pl.gg.crm.validation;

/**
 * Normalizacja numerów telefonu: zostaje opcjonalny wiodący {@code +} i cyfry
 * ({@code "+48 600-123 456"} -> {@code "+48600123456"}). Dzięki temu wyszukiwanie po fragmencie cyfr działa
 * niezależnie od tego, jak numer został wpisany.
 */
public final class PhoneNumbers {

    /** Maksymalna liczba cyfr numeru wg E.164. */
    static final int MAX_DIGITS = 15;
    static final int MIN_DIGITS = 6;

    private PhoneNumbers() {
    }

    public static String normalize(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        String digits = digitsOnly(trimmed);
        return trimmed.startsWith("+") ? "+" + digits : digits;
    }

    public static String digitsOnly(String raw) {
        return raw == null ? "" : raw.replaceAll("[^0-9]", "");
    }
}
