package pl.gg.crm.dto.contract;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Utworzenie umowy z oferty (WF31). Klient i kwota pochodzą z oferty. */
public record ContractFromOfferRequestDTO(@NotBlank @Size(max = 50) String contractNumber) {
}
