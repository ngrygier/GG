package pl.gg.crm.dto.offer;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * {@code createdById} jest null, gdy pracownik, który utworzył ofertę, został usunięty,
 * {@code contractId} - gdy z oferty nie ma jeszcze umowy.
 */
public record OfferResponseDTO(
        Integer id,
        Integer clientId,
        Integer createdById,
        String offerNumber,
        LocalDate offerDate,
        LocalDate validUntil,
        BigDecimal totalAmount,
        String status,
        String description,
        Integer contractId
) {}
