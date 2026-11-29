package pl.gg.crm.exception;

/**
 * Thrown when an operation is not allowed by a business rule
 * (e.g. duplicate data, deleting an owner, removing the last owner).
 */
public class BusinessRuleViolationException extends RuntimeException {

    public BusinessRuleViolationException(String message) {
        super(message);
    }
}
