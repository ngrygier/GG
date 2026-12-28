package pl.gg.crm.dto.offer;

import jakarta.validation.constraints.NotNull;
import pl.gg.crm.enums.OfferStatus;

/**
 * Zmiana samego statusu oferty ({@code PATCH /api/offers/{id}/status}), np. {@code {"status": "ACCEPTED"}}.
 */
public record OfferStatusRequestDTO(@NotNull OfferStatus status) {
}
