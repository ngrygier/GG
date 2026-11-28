package pl.gg.crm.exception;

import lombok.Getter;

/**
 * Żądany rekord nie istnieje. {@link GlobalExceptionHandler} zamienia go na odpowiedź 404.
 */
@Getter
public class ResourceNotFoundException extends RuntimeException {

    private final String resource;
    private final Object id;

    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " with id " + id + " not found");
        this.resource = resource;
        this.id = id;
    }
}
