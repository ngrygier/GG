package pl.gg.crm.dto.designer;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.NameRule;
import pl.gg.crm.validation.PhoneNumber;

/**
 * Pełne dane projektanta dla {@code PUT} - zastępują cały stan projektanta. Pominięte pole opcjonalne
 * (także {@code companyName} i {@code note}) jest czyszczone, więc ekran edycji musi odesłać wszystkie pola.
 */
public record DesignerUpdateRequestDTO(
        @Size(max = 50) String firstName,
        @Size(max = 50) String lastName,
        @Size(max = 150) String companyName,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @NotBlank @Email @Size(max = 100) String email,
        @Size(max = DesignerCreateRequestDTO.MAX_NOTE_LENGTH) String note
) {

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public DesignerUpdateRequestDTO {
        email = email == null ? null : email.trim();
    }

    @AssertTrue(message = "companyName or both firstName and lastName are required")
    public boolean isNameProvided() {
        return NameRule.isSatisfied(firstName, lastName, companyName);
    }
}
