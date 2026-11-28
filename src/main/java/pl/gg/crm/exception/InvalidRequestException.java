package pl.gg.crm.exception;

/**
 * Niepoprawne parametry żądania, których nie da się wyrazić adnotacjami walidacji
 * (np. sortowanie po niedozwolonym polu). {@link GlobalExceptionHandler} zamienia go na odpowiedź 400.
 */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
