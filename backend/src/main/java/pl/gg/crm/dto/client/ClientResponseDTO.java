package pl.gg.crm.dto.client;

import pl.gg.crm.enums.ClientType;

import java.time.Instant;
import java.util.List;

/**
 * Klient w API (szczegóły i listy).
 *
 * @param displayName nazwa firmy albo "Imię Nazwisko" - gotowa etykieta dla UI
 * @param designer    projektant, który polecił klienta, albo {@code null}
 */
public record ClientResponseDTO(
        Integer id,
        ClientType type,
        String firstName,
        String lastName,
        String companyName,
        String displayName,
        String email,
        String phoneNumber,
        Boolean active,
        Instant createdAt,
        List<ClientAddressResponseDTO> addresses,
        ClientDesignerDTO designer
) {
}
