package pl.gg.crm.dto.client;

import jakarta.validation.constraints.NotNull;

/**
 * Zmiana samego statusu klienta ({@code PATCH /api/clients/{id}/status}), np. przełącznik w UI.
 */
public record ClientStatusRequestDTO(@NotNull Boolean active) {
}
