package pl.gg.crm.validation;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PhoneNumbersTest {

    private final PhoneNumberValidator validator = new PhoneNumberValidator();

    @Test
    void normalizeKeepsLeadingPlusAndDigits() {
        assertThat(PhoneNumbers.normalize(" +48 600-123 456 ")).isEqualTo("+48600123456");
        assertThat(PhoneNumbers.normalize("(12) 345-67-89")).isEqualTo("123456789");
        assertThat(PhoneNumbers.normalize(null)).isNull();
    }

    @Test
    void validatorAcceptsCommonFormats() {
        assertThat(validator.isValid("+48 600 123 456", null)).isTrue();
        assertThat(validator.isValid("(12) 345-67-89", null)).isTrue();
        assertThat(validator.isValid(null, null)).isTrue();
    }

    @Test
    void validatorRejectsLettersAndWrongDigitCount() {
        assertThat(validator.isValid("600 abc 456", null)).isFalse();
        assertThat(validator.isValid("12345", null)).isFalse();
        assertThat(validator.isValid("1234567890123456", null)).isFalse();
        assertThat(validator.isValid("48+600123456", null)).isFalse();
    }
}
