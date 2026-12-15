package pl.gg.crm.security.authority.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Zmiana hasła. Nowe hasło: 12-72 znaki (72 to limit BCrypt), co najmniej jedna mała litera, wielka litera i cyfra.
 */
public record ChangePasswordRequest(
        @NotBlank String currentPassword,

        @NotBlank
        @Size(min = 12, max = 72)
        @Pattern(regexp = "(?=.*\\p{Ll})(?=.*\\p{Lu})(?=.*\\d).*",
                message = "must contain a lowercase letter, an uppercase letter and a digit")
        String newPassword
) {}
