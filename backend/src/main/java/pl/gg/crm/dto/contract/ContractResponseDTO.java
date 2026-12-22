package pl.gg.crm.dto.contract;

import pl.gg.crm.enums.ContractStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Umowa w API (lista i szczegóły).
 *
 * @param offerId    {@code null}, gdy umowa powstała niezależnie od oferty
 * @param projectId  {@code null}, dopóki umowa nie ma projektu
 * @param signedDate {@code null}, dopóki umowa nie jest podpisana
 */
public record ContractResponseDTO(
        Integer id,
        Integer clientId,
        Integer offerId,
        Integer projectId,
        String contractNumber,
        LocalDate signedDate,
        BigDecimal contractValue,
        ContractStatus status
) {
}
