package pl.gg.crm.dto.employee;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.validation.PhoneNumber;

import java.time.LocalDate;

public record EmployeeCreateRequestDTO(

        @NotNull
        Integer userId,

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

        @NotNull
        EmployeeRole position

) {}
