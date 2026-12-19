package pl.gg.crm.validation;

/**
 * Klient i projektant muszą mieć nazwę firmy albo imię i nazwisko, mogą mieć oba
 * (wspólna reguła dla tworzenia i aktualizacji).
 */
public final class NameRule {

    private NameRule() {
    }

    public static boolean isSatisfied(String firstName, String lastName, String companyName) {
        return Texts.hasText(companyName) || (Texts.hasText(firstName) && Texts.hasText(lastName));
    }
}
