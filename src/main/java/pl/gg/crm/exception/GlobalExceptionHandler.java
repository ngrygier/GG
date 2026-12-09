package pl.gg.crm.exception;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Maps exceptions to RFC 9457 problem responses ({@code application/problem+json}).
 *
 * <ul>
 *     <li>{@link ResourceNotFoundException} -> 404,</li>
 *     <li>{@link BusinessRuleViolationException}, {@link DataIntegrityViolationException} -> 409,</li>
 *     <li>{@link InvalidRequestException}, unknown sort property, failed validation of request bodies, request
 *         parameters and {@code @Validated} service arguments -> 400 with per-field messages in {@code errors}
 *         ({@code {"field": "message"}}),</li>
 *     <li>other Spring MVC errors (malformed JSON, bad parameter types, missing parameters) -> 400
 *         (handled by {@link ResponseEntityExceptionHandler}).</li>
 * </ul>
 *
 * <p>There is deliberately no catch-all {@code Exception} handler: Spring Security's
 * {@code AccessDeniedException} must reach the security filter chain to produce 401/403.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    static final String ERRORS_PROPERTY = "errors";
    static final String CROSS_PARAMETER_KEY = "parameters";
    private static final String VALIDATION_TITLE = "Validation failed";
    private static final String VALIDATION_DETAIL = "Request contains invalid fields";

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "Resource not found", ex.getMessage());
    }

    @ExceptionHandler(BusinessRuleViolationException.class)
    public ProblemDetail handleBusinessRuleViolation(BusinessRuleViolationException ex) {
        return problem(HttpStatus.CONFLICT, "Business rule violation", ex.getMessage());
    }

    @ExceptionHandler(InvalidRequestException.class)
    public ProblemDetail handleInvalidRequest(InvalidRequestException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Invalid request", ex.getMessage());
    }

    /** E.g. {@code sort=unknownField} passed down to a repository. */
    @ExceptionHandler(PropertyReferenceException.class)
    public ProblemDetail handleUnknownProperty(PropertyReferenceException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Invalid request", "Unknown property: " + ex.getPropertyName());
    }

    /** Database constraint violation (e.g. a foreign key changed concurrently). SQL details go to the log only. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrity(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation", ex);
        return problem(HttpStatus.CONFLICT, "Data integrity violation", "The operation conflicts with related data");
    }

    /**
     * Validation of {@code @Validated} service arguments, e.g. another module calling a service with invalid data.
     * The path {@code method.parameter.field} is shortened to {@code field}.
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleConstraintViolation(ConstraintViolationException ex) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(violation -> errors.putIfAbsent(fieldName(violation), violation.getMessage()));
        return validationProblem(errors);
    }

    /** Adds per-field messages to the standard 400 response for failed {@code @Valid} request bodies. */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
                                                                  HttpHeaders headers,
                                                                  HttpStatusCode status,
                                                                  WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getAllErrors()
                .forEach(error -> errors.putIfAbsent(fieldName(error, error.getObjectName()), error.getDefaultMessage()));
        return handleExceptionInternal(ex, validationProblem(errors), headers, status, request);
    }

    /**
     * Validation of method parameters ({@code @RequestParam}, {@code @ModelAttribute}, {@code @PathVariable}).
     * Cross-parameter constraints (on the method, spanning several parameters) are listed under
     * {@value #CROSS_PARAMETER_KEY}.
     */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
                                                                            HttpHeaders headers,
                                                                            HttpStatusCode status,
                                                                            WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getParameterValidationResults().forEach(result -> {
            String parameterName = result.getMethodParameter().getParameterName();
            result.getResolvableErrors()
                    .forEach(error -> errors.putIfAbsent(fieldName(error, parameterName), error.getDefaultMessage()));
        });
        ex.getCrossParameterValidationResults()
                .forEach(error -> errors.putIfAbsent(CROSS_PARAMETER_KEY, error.getDefaultMessage()));
        return handleExceptionInternal(ex, validationProblem(errors), headers, status, request);
    }

    private static ProblemDetail validationProblem(Map<String, String> errors) {
        ProblemDetail body = problem(HttpStatus.BAD_REQUEST, VALIDATION_TITLE, VALIDATION_DETAIL);
        body.setProperty(ERRORS_PROPERTY, errors);
        return body;
    }

    private static ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        return problem;
    }

    private static String fieldName(ConstraintViolation<?> violation) {
        String[] parts = violation.getPropertyPath().toString().split("\\.", 3);
        return parts.length == 3 ? parts[2] : parts[parts.length - 1];
    }

    private static String fieldName(MessageSourceResolvable error, String fallbackName) {
        return error instanceof FieldError fieldError ? fieldError.getField() : fallbackName;
    }
}
