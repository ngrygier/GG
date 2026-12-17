package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientAddressResponseDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientDesignerDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.validation.PhoneNumbers;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Mapowanie encji klienta i adresów na DTO i z powrotem, razem z normalizacją danych wejściowych
 * (trim, puste pola opcjonalne jako {@code null}, email małymi literami, telefon bez separatorów).
 *
 * <p>Adresy do odpowiedzi przekazuje wywołujący (serwis ładuje je razem z klientem), więc mapper sam nie
 * dociąga leniwych kolekcji.
 */
@Component
public class ClientMapper {

    public Client toEntity(ClientCreateRequestDTO request) {
        Client client = new Client();
        applyClientFields(client, request.firstName(), request.lastName(), request.companyName(),
                request.email(), request.phoneNumber());
        client.setIsActive(request.active() == null || request.active());
        if (request.addresses() != null) {
            request.addresses().forEach(address -> client.addAddress(toAddressEntity(address)));
        }
        return client;
    }

    public void applyUpdate(Client client, ClientUpdateRequestDTO request) {
        applyClientFields(client, request.firstName(), request.lastName(), request.companyName(),
                request.email(), request.phoneNumber());
        client.setIsActive(request.active());
    }

    public ClientAddress toAddressEntity(ClientAddressRequestDTO request) {
        ClientAddress address = new ClientAddress();
        applyAddressUpdate(address, request);
        return address;
    }

    public void applyAddressUpdate(ClientAddress address, ClientAddressRequestDTO request) {
        address.setLabel(trimToNull(request.label()));
        address.setStreet(trim(request.street()));
        address.setBuildingNumber(trim(request.buildingNumber()));
        address.setApartmentNumber(trimToNull(request.apartmentNumber()));
        address.setPostalCode(trim(request.postalCode()));
        address.setCity(trim(request.city()));
    }

    public ClientResponseDTO toResponse(Client client, List<ClientAddress> addresses) {
        return new ClientResponseDTO(
                client.getId(),
                ClientType.fromCompanyName(client.getCompanyName()),
                client.getFirstName(),
                client.getLastName(),
                client.getCompanyName(),
                displayName(client),
                client.getEmail(),
                client.getPhoneNumber(),
                client.getIsActive(),
                client.getCreatedAt(),
                client.getActiveSince(),
                addresses.stream().map(this::toAddressResponse).toList(),
                toDesigner(client.getDesigner()));
    }

    private static ClientDesignerDTO toDesigner(Designer designer) {
        return designer == null
                ? null
                : new ClientDesignerDTO(designer.getId(), designer.getFirstName(), designer.getLastName());
    }

    public ClientAddressResponseDTO toAddressResponse(ClientAddress address) {
        return new ClientAddressResponseDTO(
                address.getId(),
                address.getLabel(),
                address.getStreet(),
                address.getBuildingNumber(),
                address.getApartmentNumber(),
                address.getPostalCode(),
                address.getCity());
    }

    private static void applyClientFields(Client client, String firstName, String lastName, String companyName,
                                          String email, String phoneNumber) {
        client.setFirstName(trimToNull(firstName));
        client.setLastName(trimToNull(lastName));
        client.setCompanyName(trimToNull(companyName));
        client.setEmail(email == null ? null : email.trim().toLowerCase(Locale.ROOT));
        client.setPhoneNumber(PhoneNumbers.normalize(phoneNumber));
    }

    private static String displayName(Client client) {
        if (ClientType.fromCompanyName(client.getCompanyName()) == ClientType.COMPANY) {
            return client.getCompanyName();
        }
        return Stream.of(client.getFirstName(), client.getLastName())
                .filter(part -> part != null && !part.isBlank())
                .collect(Collectors.joining(" "));
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
