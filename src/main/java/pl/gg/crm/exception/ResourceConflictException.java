package pl.gg.crm.exception;

/**
 * Operacja jest sprzeczna ze stanem danych (np. usunięcie klienta, który ma oferty).
 * {@link GlobalExceptionHandler} zamienia go na odpowiedź 409.
 */
public class ResourceConflictException extends RuntimeException {

    public ResourceConflictException(String message) {
        super(message);
    }
}
