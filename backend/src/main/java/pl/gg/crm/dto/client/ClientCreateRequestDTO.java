package pl.gg.crm.dto.client;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.validation.NameRule;
import pl.gg.crm.validation.PhoneNumber;

import java.util.List;

/**
 * Nowy klient, opcjonalnie od razu z adresami (zapisywanymi w tej samej transakcji).
 *
 * @param active     czy klient jest aktywny; pominięte = {@code true}
 * @param designerId projektant, który polecił klienta; pominięte = brak
 */
public record ClientCreateRequestDTO(
        @Size(max = 50) String firstName,
        @Size(max = 50) String lastName,
        @Size(max = 150) String companyName,
        @NotBlank @Email @Size(max = 100) String email,
        @NotBlank @PhoneNumber @Size(max = 20) String phoneNumber,
        @Size(max = ClientCreateRequestDTO.MAX_ADDRESSES) List<@NotNull @Valid ClientAddressRequestDTO> addresses,
        Boolean active,
        Integer designerId
) {

    /** Maksymalna liczba adresów klienta - także przy dodawaniu przez {@code /api/clients/{id}/addresses}. */
    public static final int MAX_ADDRESSES = 10;

    /** Email jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public ClientCreateRequestDTO {
        email = email == null ? null : email.trim();
    }

    @AssertTrue(message = "companyName or both firstName and lastName are required")
    public boolean isNameProvided() {
        return NameRule.isSatisfied(firstName, lastName, companyName);
    }
}
