package pl.gg.crm.dto.client;

/** @param label własna nazwa adresu albo {@code null} */
public record ClientAddressResponseDTO(
        Integer id,
        String label,
        String street,
        String buildingNumber,
        String apartmentNumber,
        String postalCode,
        String city
) {
}
