package pl.gg.crm.dto.client;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class ClientRequestValidationTest {

    private static final ValidatorFactory FACTORY = Validation.buildDefaultValidatorFactory();
    private static final Validator VALIDATOR = FACTORY.getValidator();

    @AfterAll
    static void close() {
        FACTORY.close();
    }

    @Test
    void individualWithFullNameIsValid() {
        assertThat(violations(create("Jan", "Kowalski", null, "jan@example.com", "600 123 456", null))).isEmpty();
    }

    @Test
    void companyWithoutPersonIsValid() {
        assertThat(violations(create(null, null, "ACME Sp. z o.o.", "biuro@acme.pl", "+48 12 345 67 89", List.of())))
                .isEmpty();
    }

    @Test
    void nameIsRequiredAsCompanyOrFirstAndLastName() {
        assertThat(paths(create("Jan", null, null, "jan@example.com", "600123456", null)))
                .containsExactly("nameProvided");
        assertThat(paths(create(null, null, "  ", "jan@example.com", "600123456", null)))
                .containsExactly("nameProvided");
    }

    @Test
    void emailAndPhoneAreRequiredAndValidated() {
        assertThat(paths(create("Jan", "Kowalski", null, "", "", null)))
                .contains("email", "phoneNumber");
        assertThat(paths(create("Jan", "Kowalski", null, "not-an-email", "abc123", null)))
                .containsExactlyInAnyOrder("email", "phoneNumber");
    }

    @Test
    void emailIsTrimmedBeforeValidation() {
        ClientCreateRequestDTO request = create("Jan", "Kowalski", null, "  jan@example.com ", "600123456", null);
        assertThat(request.email()).isEqualTo("jan@example.com");
        assertThat(violations(request)).isEmpty();
    }

    @Test
    void phoneNeedsAtLeastSixDigits() {
        assertThat(paths(create("Jan", "Kowalski", null, "jan@example.com", "12-34", null)))
                .containsExactly("phoneNumber");
    }

    @Test
    void lengthsFollowDatabaseColumns() {
        assertThat(paths(create("x".repeat(51), "Kowalski", "y".repeat(151), "jan@example.com", "600123456", null)))
                .containsExactlyInAnyOrder("firstName", "companyName");
    }

    @Test
    void nestedAddressesAreValidated() {
        ClientAddressRequestDTO invalid = new ClientAddressRequestDTO(null, "", "1", null, "00-001", "Warszawa");
        assertThat(paths(create("Jan", "Kowalski", null, "jan@example.com", "600123456", List.of(invalid))))
                .containsExactly("addresses[0].street");
    }

    @Test
    void atMostTenAddressesOnCreate() {
        ClientAddressRequestDTO address = new ClientAddressRequestDTO(null, "Długa", "1", null, "00-001", "Warszawa");
        List<ClientAddressRequestDTO> eleven = java.util.Collections.nCopies(11, address);
        assertThat(paths(create("Jan", "Kowalski", null, "jan@example.com", "600123456", eleven)))
                .containsExactly("addresses");
    }

    @Test
    void updateRequestUsesTheSameNameRule() {
        ClientUpdateRequestDTO request = new ClientUpdateRequestDTO(null, "Kowalski", null, "jan@example.com", "600123456", true, null);
        assertThat(VALIDATOR.validate(request)).extracting(v -> v.getPropertyPath().toString())
                .containsExactly("nameProvided");
    }

    @Test
    void updateRequiresActive() {
        ClientUpdateRequestDTO request = new ClientUpdateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null);
        assertThat(VALIDATOR.validate(request)).extracting(v -> v.getPropertyPath().toString())
                .containsExactly("active");
    }

    private static ClientCreateRequestDTO create(String firstName, String lastName, String companyName,
                                              String email, String phone, List<ClientAddressRequestDTO> addresses) {
        return new ClientCreateRequestDTO(firstName, lastName, companyName, email, phone, addresses, null, null);
    }

    private static Set<ConstraintViolation<ClientCreateRequestDTO>> violations(ClientCreateRequestDTO request) {
        return VALIDATOR.validate(request);
    }

    private static List<String> paths(ClientCreateRequestDTO request) {
        return violations(request).stream().map(v -> v.getPropertyPath().toString()).distinct().toList();
    }
}
