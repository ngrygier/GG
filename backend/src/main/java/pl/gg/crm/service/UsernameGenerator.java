package pl.gg.crm.service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Kandydaci na login pracownika: kolejne początkowe litery imienia + całe nazwisko,
 * np. Jan Kowalski -> {@code jkowalski}, {@code jakowalski}, {@code jankowalski}.
 *
 * <p>Login zawiera wyłącznie małe litery a-z i cyfry: polskie znaki są zamieniane na odpowiedniki
 * bez znaków diakrytycznych (ą -> a, ł -> l, ż -> z), a spacje, myślniki i apostrofy są usuwane
 * (Anna Nowak-Kowalska -> {@code anowakkowalska}).
 */
public final class UsernameGenerator {

    /** Długość kolumny {@code users.username}. */
    public static final int MAX_LENGTH = 50;

    private static final Pattern COMBINING_MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern NOT_ALLOWED = Pattern.compile("[^a-z0-9]");

    private UsernameGenerator() {
    }

    /**
     * Kandydaci w kolejności prób. Pusta lista, gdy imię lub nazwisko nie zawiera żadnej litery,
     * z której da się zbudować login.
     */
    public static List<String> candidates(String firstName, String lastName) {
        String first = normalize(firstName);
        String last = normalize(lastName);
        if (first.isEmpty() || last.isEmpty()) {
            return List.of();
        }
        // LinkedHashSet: po przycięciu do MAX_LENGTH kilku kandydatów może dać ten sam login.
        Set<String> candidates = new LinkedHashSet<>();
        for (int letters = 1; letters <= first.length(); letters++) {
            String candidate = first.substring(0, letters) + last;
            candidates.add(candidate.length() > MAX_LENGTH ? candidate.substring(0, MAX_LENGTH) : candidate);
        }
        return new ArrayList<>(candidates);
    }

    static String normalize(String value) {
        if (value == null) {
            return "";
        }
        // "ł" nie rozkłada się w NFD na "l" + znak diakrytyczny, więc zamieniamy je ręcznie.
        String lower = value.toLowerCase(Locale.ROOT).replace('ł', 'l');
        String withoutMarks = COMBINING_MARKS.matcher(Normalizer.normalize(lower, Normalizer.Form.NFD)).replaceAll("");
        return NOT_ALLOWED.matcher(withoutMarks).replaceAll("");
    }
}
