package pl.gg.crm.dto.client;

public record ClientAddressResponseDTO(
        Integer id,
        String street,
        String buildingNumber,
        String apartmentNumber,
        String postalCode,
        String city
) {
}
