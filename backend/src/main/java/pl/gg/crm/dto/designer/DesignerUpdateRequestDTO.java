package pl.gg.crm.dto.designer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.PhoneNumber;

/** Pełne dane projektanta dla {@code PUT} - zastępują cały stan projektanta. */
public record DesignerUpdateRequestDTO(
        @NotBlank @Size(max = 50) String firstName,
        @NotBlank @Size(max = 50) String lastName,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @NotBlank @Email @Size(max = 100) String email
) {

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public DesignerUpdateRequestDTO {
        email = email == null ? null : email.trim();
    }
}
