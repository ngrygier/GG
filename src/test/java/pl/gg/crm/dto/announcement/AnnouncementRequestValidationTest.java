package pl.gg.crm.dto.announcement;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class AnnouncementRequestValidationTest {

    private static final ValidatorFactory FACTORY = Validation.buildDefaultValidatorFactory();
    private static final Validator VALIDATOR = FACTORY.getValidator();

    @AfterAll
    static void close() {
        FACTORY.close();
    }

    @Test
    void announcementWithoutExpiryIsValid() {
        assertThat(paths(new AnnouncementRequestDTO("Tytuł", "Treść", null))).isEmpty();
    }

    @Test
    void titleAndContentAreRequired() {
        assertThat(paths(new AnnouncementRequestDTO(" ", null, null))).containsExactlyInAnyOrder("title", "content");
    }

    @Test
    void lengthsAreLimited() {
        assertThat(paths(new AnnouncementRequestDTO("x".repeat(201),
                "x".repeat(AnnouncementRequestDTO.MAX_CONTENT_LENGTH + 1), null)))
                .containsExactlyInAnyOrder("title", "content");
    }

    @Test
    void expiryMustBeInSupportedRange() {
        assertThat(paths(new AnnouncementRequestDTO("T", "C", Instant.parse("1800-01-01T00:00:00Z"))))
                .containsExactly("expiresAtSupported");
    }

    private static Set<String> paths(AnnouncementRequestDTO request) {
        return VALIDATOR.validate(request).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }
}
