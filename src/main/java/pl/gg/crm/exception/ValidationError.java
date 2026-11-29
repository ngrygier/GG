package pl.gg.crm.exception;

/**
 * Pojedynczy błąd walidacji zwracany w polu {@code errors} odpowiedzi 400.
 */
public record ValidationError(String field, String message) {
}
