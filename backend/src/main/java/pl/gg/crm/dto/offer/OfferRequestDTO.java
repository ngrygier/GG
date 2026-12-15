package pl.gg.crm.dto.offer;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.OfferStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Tworzenie i edycja oferty (WF22). */
public record OfferRequestDTO(

        @NotNull
        Integer clientId,

        @NotBlank
        @Size(max = 50)
        String offerNumber,

        @NotNull
        LocalDate offerDate,

        @NotNull
        LocalDate validUntil,

        // w bazie numeric(12,2)
        @NotNull
        @DecimalMin("0.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal totalAmount,

        @NotNull
        OfferStatus status,

        String description

) {}
