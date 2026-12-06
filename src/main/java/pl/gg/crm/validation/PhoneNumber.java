package pl.gg.crm.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Numer telefonu: opcjonalny wiodący {@code +}, cyfry, spacje, myślniki i nawiasy; po normalizacji 6-15 cyfr.
 * {@code null} jest poprawny - obowiązkowość wymuszamy osobno przez {@code @NotBlank}.
 */
@Documented
@Constraint(validatedBy = PhoneNumberValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
public @interface PhoneNumber {

    String message() default "must be a valid phone number (6-15 digits, optional leading +)";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
