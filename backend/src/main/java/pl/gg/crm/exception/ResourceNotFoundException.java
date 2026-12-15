package pl.gg.crm.exception;

/**
 * Thrown when a requested entity does not exist. {@link GlobalExceptionHandler} maps it to 404.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    /** Standard message "{resource} with id {id} not found", e.g. "Client with id 5 not found". */
    public ResourceNotFoundException(String resource, Object id) {
        this(resource + " with id " + id + " not found");
    }
}
