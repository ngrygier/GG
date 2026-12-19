package pl.gg.crm.dto.client;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.NameRule;
import pl.gg.crm.validation.PhoneNumber;

/**
 * Pełne dane klienta dla {@code PUT} (pominięte pole opcjonalne = wyczyszczenie wartości).
 * {@code active} jest wymagane, bo PUT zastępuje cały stan klienta.
 * Adresy nie są tu zmieniane - mają własne endpointy {@code /api/clients/{id}/addresses}.
 * {@code designerId} pominięte = klient bez projektanta.
 */
public record ClientUpdateRequestDTO(
        @Size(max = 50) String firstName,
        @Size(max = 50) String lastName,
        @Size(max = 150) String companyName,
        @NotBlank @Email @Size(max = 100) String email,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @NotNull Boolean active,
        Integer designerId
) {

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public ClientUpdateRequestDTO {
        email = email == null ? null : email.trim();
    }

    @AssertTrue(message = "companyName or both firstName and lastName are required")
    public boolean isNameProvided() {
        return NameRule.isSatisfied(firstName, lastName, companyName);
    }
}
