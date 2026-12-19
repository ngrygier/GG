package pl.gg.crm.dto.designer;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.NameRule;
import pl.gg.crm.validation.PhoneNumber;

/**
 * Nowy projektant. Telefon i email są wymagane, a do tego nazwa firmy albo imię i nazwisko (mogą być oba).
 *
 * @param note dowolna notatka; opcjonalna
 */
public record DesignerCreateRequestDTO(
        @Size(max = 50) String firstName,
        @Size(max = 50) String lastName,
        @Size(max = 150) String companyName,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @NotBlank @Email @Size(max = 100) String email,
        @Size(max = DesignerCreateRequestDTO.MAX_NOTE_LENGTH) String note
) {

    /** Maksymalna długość notatki - także przy aktualizacji. */
    public static final int MAX_NOTE_LENGTH = 2000;

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public DesignerCreateRequestDTO {
        email = email == null ? null : email.trim();
    }

    @AssertTrue(message = "companyName or both firstName and lastName are required")
    public boolean isNameProvided() {
        return NameRule.isSatisfied(firstName, lastName, companyName);
    }
}
