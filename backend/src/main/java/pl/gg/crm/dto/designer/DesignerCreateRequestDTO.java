package pl.gg.crm.dto.designer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.PhoneNumber;

/** Nowy projektant - wszystkie pola są wymagane (kolumny NOT NULL w tabeli {@code designers}). */
public record DesignerCreateRequestDTO(
        @NotBlank @Size(max = 50) String firstName,
        @NotBlank @Size(max = 50) String lastName,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @NotBlank @Email @Size(max = 100) String email
) {

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public DesignerCreateRequestDTO {
        email = email == null ? null : email.trim();
    }
}
