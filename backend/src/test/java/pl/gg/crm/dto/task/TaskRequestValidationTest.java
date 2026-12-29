package pl.gg.crm.dto.task;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.assertj.core.api.InstanceOfAssertFactories;
import org.junit.jupiter.api.Test;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.as;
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
        assertThat(paths(new TaskRequestDTO("Pomiar", "Opis", Set.of(5), null, null))).isEmpty();
    }

    @Test
    void nameDescriptionAndEmployeesAreRequired() {
        assertThat(paths(new TaskRequestDTO(" ", "", null, 3, null)))
                .containsExactlyInAnyOrder("name", "description", "employeeIds");
    }

    @Test
    void atLeastOneEmployeeIsRequired() {
        assertThat(paths(new TaskRequestDTO("A", "B", Set.of(), null, null))).containsExactly("employeeIds");
    }

    @Test
    void severalEmployeesAreValid() {
        assertThat(paths(new TaskRequestDTO("A", "B", Set.of(5, 6, 7), null, null))).isEmpty();
    }

    @Test
    void employeeIdsMustNotContainNull() {
        Set<Integer> ids = new HashSet<>(Arrays.asList(5, null));

        assertThat(paths(new TaskRequestDTO("A", "B", ids, null, null)))
                .singleElement(as(InstanceOfAssertFactories.STRING)).startsWith("employeeIds");
    }

    @Test
    void lengthsAreLimited() {
        assertThat(paths(new TaskRequestDTO("x".repeat(256), "x".repeat(TaskDetailsRequest.MAX_DESCRIPTION_LENGTH + 1), Set.of(5),
                null, null)))
                .containsExactlyInAnyOrder("name", "description");
    }

    @Test
    void deadlineMustBeInSupportedRange() {
        assertThat(paths(new TaskRequestDTO("A", "B", Set.of(5), null, Instant.parse("1899-12-31T23:59:59Z"))))
                .containsExactly("deadlineSupported");
        assertThat(paths(new TaskRequestDTO("A", "B", Set.of(5), null, Instant.parse("2026-12-20T15:00:00Z")))).isEmpty();
    }

    @Test
    void myTaskWithoutProjectAndDeadlineIsValid() {
        assertThat(paths(new MyTaskRequestDTO("Okucia", "Zamówić", null, null))).isEmpty();
        assertThat(paths(new MyTaskRequestDTO("Okucia", "Zamówić", 3, Instant.parse("2026-12-20T15:00:00Z")))).isEmpty();
    }

    @Test
    void myTaskHasSameRulesAsTask() {
        assertThat(paths(new MyTaskRequestDTO(" ", "", null, null))).containsExactlyInAnyOrder("name", "description");
        assertThat(paths(new MyTaskRequestDTO("x".repeat(256),
                "x".repeat(TaskDetailsRequest.MAX_DESCRIPTION_LENGTH + 1), null, null)))
                .containsExactlyInAnyOrder("name", "description");
        assertThat(paths(new MyTaskRequestDTO("A", "B", null, Instant.parse("1899-12-31T23:59:59Z"))))
                .containsExactly("deadlineSupported");
    }

    @Test
    void statusIsRequired() {
        assertThat(VALIDATOR.validate(new TaskStatusRequestDTO(null))).hasSize(1);
        assertThat(VALIDATOR.validate(new TaskStatusRequestDTO(TaskStatus.IN_PROGRESS))).isEmpty();
    }

    private static Set<String> paths(Object request) {
        Set<ConstraintViolation<Object>> violations = VALIDATOR.validate(request);
        return violations.stream().map(violation -> violation.getPropertyPath().toString()).collect(Collectors.toSet());
    }
}
