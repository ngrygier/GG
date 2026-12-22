package pl.gg.crm.dto.contract;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.ContractStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Tworzenie i edycja umowy (WF28).
 *
 * @param projectId  opcjonalny projekt tego samego klienta
 * @param signedDate wymagana dla statusu SIGNED, dla pozostałych musi być pusta
 */
public record ContractRequestDTO(

        @NotNull
        Integer clientId,

        Integer projectId,

        @NotBlank
        @Size(max = 50)
        String contractNumber,

        LocalDate signedDate,

        // w bazie numeric(12,2)
        @NotNull
        @DecimalMin("0.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal contractValue,

        @NotNull
        ContractStatus status

) {}
