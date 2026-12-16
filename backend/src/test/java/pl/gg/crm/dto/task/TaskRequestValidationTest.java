package pl.gg.crm.dto.task;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class TaskRequestValidationTest {

    private static final ValidatorFactory FACTORY = Validation.buildDefaultValidatorFactory();
    private static final Validator VALIDATOR = FACTORY.getValidator();

    @AfterAll
    static void close() {
        FACTORY.close();
    }

    @Test
    void taskWithoutProjectAndDeadlineIsValid() {
        assertThat(paths(new TaskRequestDTO("Pomiar", "Opis", 5, null, null))).isEmpty();
    }

    @Test
    void nameDescriptionAndEmployeeAreRequired() {
        assertThat(paths(new TaskRequestDTO(" ", "", null, 3, null)))
                .containsExactlyInAnyOrder("name", "description", "employeeId");
    }

    @Test
    void lengthsAreLimited() {
        assertThat(paths(new TaskRequestDTO("x".repeat(256), "x".repeat(TaskRequestDTO.MAX_DESCRIPTION_LENGTH + 1), 5,
                null, null)))
                .containsExactlyInAnyOrder("name", "description");
    }

    @Test
    void deadlineMustBeInSupportedRange() {
        assertThat(paths(new TaskRequestDTO("A", "B", 5, null, Instant.parse("1899-12-31T23:59:59Z"))))
                .containsExactly("deadlineSupported");
        assertThat(paths(new TaskRequestDTO("A", "B", 5, null, Instant.parse("2026-12-20T15:00:00Z")))).isEmpty();
    }

    @Test
    void statusIsRequired() {
        assertThat(VALIDATOR.validate(new TaskStatusRequestDTO(null))).hasSize(1);
        assertThat(VALIDATOR.validate(new TaskStatusRequestDTO(TaskStatus.IN_PROGRESS))).isEmpty();
    }

    private static Set<String> paths(TaskRequestDTO request) {
        Set<ConstraintViolation<TaskRequestDTO>> violations = VALIDATOR.validate(request);
        return violations.stream().map(violation -> violation.getPropertyPath().toString()).collect(Collectors.toSet());
    }
}
