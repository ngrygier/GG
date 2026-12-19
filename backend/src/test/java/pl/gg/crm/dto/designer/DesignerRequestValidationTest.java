package pl.gg.crm.dto.designer;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DesignerRequestValidationTest {

    private static final ValidatorFactory FACTORY = Validation.buildDefaultValidatorFactory();
    private static final Validator VALIDATOR = FACTORY.getValidator();

    @AfterAll
    static void close() {
        FACTORY.close();
    }

    @Test
    void fullNameOrCompanyNameOrBothAreValid() {
        assertValid("Anna", "Nowak", null);
        assertValid(null, null, "Studio AN");
        assertValid("Anna", "Nowak", "Studio AN");
        assertValid("Anna", null, "Studio AN");
    }

    @Test
    void missingOrIncompleteNameWithoutCompanyIsRejected() {
        assertNameRejected(null, null, null);
        assertNameRejected(" ", "", "  ");
        assertNameRejected("Anna", null, null);
        assertNameRejected(null, "Nowak", " ");
    }

    @Test
    void companyNameAndNoteLengthsAreLimited() {
        String company = "x".repeat(151);
        String note = "x".repeat(DesignerCreateRequestDTO.MAX_NOTE_LENGTH + 1);

        assertThat(paths(new DesignerCreateRequestDTO(null, null, company, "600123456", "a@example.com", note)))
                .containsExactlyInAnyOrder("companyName", "note");
        assertThat(paths(new DesignerUpdateRequestDTO(null, null, company, "600123456", "a@example.com", note)))
                .containsExactlyInAnyOrder("companyName", "note");
    }

    private static void assertValid(String firstName, String lastName, String companyName) {
        assertThat(createPaths(firstName, lastName, companyName)).isEmpty();
        assertThat(updatePaths(firstName, lastName, companyName)).isEmpty();
    }

    private static void assertNameRejected(String firstName, String lastName, String companyName) {
        assertThat(createPaths(firstName, lastName, companyName)).containsExactly("nameProvided");
        assertThat(updatePaths(firstName, lastName, companyName)).containsExactly("nameProvided");
    }

    private static List<String> createPaths(String firstName, String lastName, String companyName) {
        return paths(new DesignerCreateRequestDTO(firstName, lastName, companyName, "600123456", "a@example.com", null));
    }

    private static List<String> updatePaths(String firstName, String lastName, String companyName) {
        return paths(new DesignerUpdateRequestDTO(firstName, lastName, companyName, "600123456", "a@example.com", null));
    }

    private static List<String> paths(Object request) {
        return VALIDATOR.validate(request).stream().map(v -> v.getPropertyPath().toString()).toList();
    }
}
