package pl.gg.crm.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.regex.Pattern;

public class PhoneNumberValidator implements ConstraintValidator<PhoneNumber, String> {

    private static final Pattern ALLOWED = Pattern.compile("^\\s*\\+?[0-9 ()\\-]+$");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null) {
            return true;
        }
        if (!ALLOWED.matcher(value).matches()) {
            return false;
        }
        int digits = PhoneNumbers.digitsOnly(value).length();
        return digits >= PhoneNumbers.MIN_DIGITS && digits <= PhoneNumbers.MAX_DIGITS;
    }
}
