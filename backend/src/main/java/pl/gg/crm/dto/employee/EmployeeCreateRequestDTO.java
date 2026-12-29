package pl.gg.crm.dto.employee;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.validation.ContractDates;
import pl.gg.crm.validation.PhoneNumber;

import java.time.LocalDate;

/**
 * Nowy pracownik. Konto użytkownika (login, hasło tymczasowe) jest zakładane automatycznie,
 * dlatego zamiast {@code userId} podaje się e-mail konta.
 */
public record EmployeeCreateRequestDTO(

        @NotBlank
        @Size(max = 50)
        String firstName,

        @NotBlank
        @Size(max = 50)
        String lastName,

        @NotBlank
        @Email
        @Size(max = 100)
        String email,

        @NotBlank
        @PhoneNumber
        @Size(max = 20)
        String phoneNumber,

        @NotNull
        LocalDate hireDate,

        /** {@code null} - umowa na czas nieokreślony. */
        LocalDate contractExpireDate,

        @NotNull
        EmployeeRole position

) {

    /** E-mail jest przycinany przed walidacją - {@code @Email} odrzuciłby spacje skopiowane razem z adresem. */
    public EmployeeCreateRequestDTO {
        email = email == null ? null : email.trim();
    }

    @AssertTrue(message = "contractExpireDate must not be before hireDate")
    public boolean isContractExpireDateValid() {
        return ContractDates.isValid(hireDate, contractExpireDate);
    }
}
