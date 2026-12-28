package pl.gg.crm.dto.contract;

import jakarta.validation.constraints.NotNull;
import pl.gg.crm.enums.ContractStatus;

import java.time.LocalDate;

/**
 * Zmiana samego statusu umowy ({@code PATCH /api/contracts/{id}/status}),
 * np. {@code {"status": "SIGNED", "signedDate": "2026-12-22"}}.
 *
 * @param signedDate wymagana przy podpisaniu; powrót do DRAFT lub SENT czyści datę
 */
public record ContractStatusRequestDTO(@NotNull ContractStatus status, LocalDate signedDate) {
}
