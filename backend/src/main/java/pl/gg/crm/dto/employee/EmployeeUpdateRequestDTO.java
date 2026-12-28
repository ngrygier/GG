package pl.gg.crm.dto.employee;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.validation.ContractDates;
import pl.gg.crm.validation.PhoneNumber;

import java.time.LocalDate;

/**
 * Update payload. The linked user account cannot be changed, so there is no userId.
 */
public record EmployeeUpdateRequestDTO(

        @NotBlank
        @Size(max = 50)
        String firstName,

        @NotBlank
        @Size(max = 50)
        String lastName,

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

    @AssertTrue(message = "contractExpireDate must not be before hireDate")
    public boolean isContractExpireDateValid() {
        return ContractDates.isValid(hireDate, contractExpireDate);
    }
}
