package pl.gg.crm.dto.client;

/**
 * Klient musi mieć nazwę firmy albo imię i nazwisko (wspólna reguła dla tworzenia i aktualizacji).
 */
final class ClientNameRule {

    private ClientNameRule() {
    }

    static boolean isSatisfied(String firstName, String lastName, String companyName) {
        return hasText(companyName) || (hasText(firstName) && hasText(lastName));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
