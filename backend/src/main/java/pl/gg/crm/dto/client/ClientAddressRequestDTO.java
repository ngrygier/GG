package pl.gg.crm.dto.client;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Dane adresu klienta (tworzenie i aktualizacja). Długości zgodne z kolumnami {@code client_addresses}.
 * Kod pocztowy bez wymuszonego formatu PL - dopuszczamy klientów zagranicznych.
 *
 * @param label własna nazwa adresu, np. "Siedziba główna" (opcjonalna; pominięta lub pusta = brak nazwy)
 */
public record ClientAddressRequestDTO(
        @Size(max = 50) String label,
        @NotBlank @Size(max = 100) String street,
        @NotBlank @Size(max = 10) String buildingNumber,
        @Size(max = 10) String apartmentNumber,
        @NotBlank @Size(max = 10) String postalCode,
        @NotBlank @Size(max = 100) String city
) {
}
