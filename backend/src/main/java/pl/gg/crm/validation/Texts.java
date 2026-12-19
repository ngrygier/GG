package pl.gg.crm.validation;

/**
 * Wspólna definicja "pustego" tekstu dla walidacji i normalizacji - dzięki temu wartość przyjęta przez walidację
 * nie zamienia się potem w {@code null} w mapperze.
 *
 * <p>Z brzegów usuwane są wszystkie spacje Unicode (także twarda) i znaki sterujące. Same {@code trim()}
 * i {@code strip()} nie wystarczą: pierwsze pomija np. {@code U+2003}, drugie {@code U+0001}.
 */
public final class Texts {

    private Texts() {
    }

    public static boolean hasText(String value) {
        return stripToNull(value) != null;
    }

    /** Tekst bez pustych znaków na brzegach albo {@code null}, jeśli nic nie zostaje. */
    public static String stripToNull(String value) {
        if (value == null) {
            return null;
        }
        int start = 0;
        int end = value.length();
        while (start < end && isBlank(value.charAt(start))) {
            start++;
        }
        while (end > start && isBlank(value.charAt(end - 1))) {
            end--;
        }
        return start == end ? null : value.substring(start, end);
    }

    private static boolean isBlank(char c) {
        return Character.isWhitespace(c) || Character.isSpaceChar(c) || Character.isISOControl(c);
    }
}
