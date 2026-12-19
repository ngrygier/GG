package pl.gg.crm.mapper;

import pl.gg.crm.validation.Texts;

import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Etykieta klienta i projektanta dla UI: nazwa firmy albo "Imię Nazwisko". */
final class DisplayNames {

    private DisplayNames() {
    }

    static String of(String firstName, String lastName, String companyName) {
        if (Texts.hasText(companyName)) {
            return companyName;
        }
        return Stream.of(firstName, lastName).filter(Texts::hasText).collect(Collectors.joining(" "));
    }
}
