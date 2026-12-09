package pl.gg.crm.exception;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import jakarta.validation.Valid;
import jakarta.validation.constraintvalidation.SupportedValidationTarget;
import jakarta.validation.constraintvalidation.ValidationTarget;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.Objects;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Format odpowiedzi błędów (ProblemDetail) niezależnie od bezpieczeństwa - filtry są wyłączone.
 */
@WebMvcTest(controllers = GlobalExceptionHandlerTest.ThrowingController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandlerTest.ThrowingController.class)
class GlobalExceptionHandlerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void notFoundIsMappedTo404ProblemDetail() throws Exception {
        mvc.perform(get("/test/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Client with id 5 not found"));
    }

    @Test
    void conflictIsMappedTo409() throws Exception {
        mvc.perform(get("/test/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("has offers"));
    }

    @Test
    void invalidRequestIsMappedTo400() throws Exception {
        mvc.perform(get("/test/invalid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("bad sort"));
    }

    @Test
    void bodyValidationErrorsAreListedPerField() throws Exception {
        mvc.perform(post("/test/body").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation failed"))
                .andExpect(jsonPath("$.errors.name").isNotEmpty());
    }

    @Test
    void parameterValidationErrorsAreListedPerParameter() throws Exception {
        mvc.perform(get("/test/param").param("q", "x"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.q").isNotEmpty());
    }

    @Test
    void crossParameterValidationErrorsAreListed() throws Exception {
        // Spring MVC zgłasza błąd tylko przy błędzie pojedynczego parametru - sam cross-parameter jest pomijany
        // (MethodValidationResult.hasErrors), więc "a" jest też za długie.
        String tooLong = "x".repeat(11);
        mvc.perform(get("/test/cross").param("a", tooLong).param("b", tooLong))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.a").isNotEmpty())
                .andExpect(jsonPath("$.errors.parameters").value("a and b must differ"));
    }

    @Test
    void malformedJsonIsBadRequestProblemDetail() throws Exception {
        mvc.perform(post("/test/body").contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void serviceArgumentValidationIsMappedTo400() throws Exception {
        mvc.perform(get("/test/constraint"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").isNotEmpty());
    }

    record Body(@NotBlank String name) {
    }

    /** Ograniczenie na kilka parametrów naraz (cross-parameter). */
    @Constraint(validatedBy = DistinctParametersValidator.class)
    @Target(ElementType.METHOD)
    @Retention(RetentionPolicy.RUNTIME)
    @interface DistinctParameters {
        String message() default "a and b must differ";

        Class<?>[] groups() default {};

        Class<? extends Payload>[] payload() default {};
    }

    @SupportedValidationTarget(ValidationTarget.PARAMETERS)
    public static class DistinctParametersValidator implements ConstraintValidator<DistinctParameters, Object[]> {
        @Override
        public boolean isValid(Object[] values, ConstraintValidatorContext context) {
            return !Objects.equals(values[0], values[1]);
        }
    }

    @RestController
    static class ThrowingController {

        @GetMapping("/test/not-found")
        void notFound() {
            throw new ResourceNotFoundException("Client", 5);
        }

        @GetMapping("/test/conflict")
        void conflict() {
            throw new BusinessRuleViolationException("has offers");
        }

        @GetMapping("/test/invalid")
        void invalid() {
            throw new InvalidRequestException("bad sort");
        }

        @PostMapping("/test/body")
        void body(@Valid @RequestBody Body body) {
        }

        @GetMapping("/test/constraint")
        void constraint() {
            try (jakarta.validation.ValidatorFactory factory = jakarta.validation.Validation.buildDefaultValidatorFactory()) {
                var violations = factory.getValidator().validate(new Body(""));
                throw new jakarta.validation.ConstraintViolationException(violations);
            }
        }

        @DistinctParameters
        @GetMapping("/test/cross")
        void cross(@RequestParam @Size(max = 10) String a, @RequestParam String b) {
        }

        @GetMapping("/test/param")
        void param(@RequestParam @Size(min = 2) String q) {
        }
    }
}
