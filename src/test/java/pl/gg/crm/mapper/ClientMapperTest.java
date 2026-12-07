package pl.gg.crm.mapper;

import org.junit.jupiter.api.Test;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.enums.ClientType;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ClientMapperTest {

    private final ClientMapper mapper = new ClientMapper();

    @Test
    void toEntityNormalizesInputAndLinksAddresses() {
        ClientCreateRequestDTO request = new ClientCreateRequestDTO(" Jan ", " Kowalski ", "  ", " Jan@Example.COM ",
                "+48 600-123-456",
                List.of(new ClientAddressRequestDTO(" Długa ", " 5 ", " ", " 00-001 ", " Kraków ")), null);

        Client client = mapper.toEntity(request);

        assertThat(client.getFirstName()).isEqualTo("Jan");
        assertThat(client.getLastName()).isEqualTo("Kowalski");
        assertThat(client.getCompanyName()).isNull();
        assertThat(client.getEmail()).isEqualTo("jan@example.com");
        assertThat(client.getPhoneNumber()).isEqualTo("+48600123456");
        assertThat(client.getAddresses()).singleElement().satisfies(address -> {
            assertThat(address.getClient()).isSameAs(client);
            assertThat(address.getStreet()).isEqualTo("Długa");
            assertThat(address.getApartmentNumber()).isNull();
            assertThat(address.getCity()).isEqualTo("Kraków");
        });
    }

    @Test
    void toEntityWithoutAddressesGivesEmptyList() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null));
        assertThat(client.getAddresses()).isEmpty();
    }

    @Test
    void blankCompanyNameFromDatabaseMeansIndividual() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null));
        client.setCompanyName("  ");

        ClientResponseDTO response = mapper.toResponse(client, client.getAddresses());

        assertThat(response.type()).isEqualTo(ClientType.INDIVIDUAL);
        assertThat(response.displayName()).isEqualTo("Jan Kowalski");
    }

    @Test
    void newClientIsActiveUnlessStatedOtherwise() {
        Client defaulted = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null));
        Client inactive = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, false));

        assertThat(defaulted.getIsActive()).isTrue();
        assertThat(inactive.getIsActive()).isFalse();
        assertThat(mapper.toResponse(inactive, inactive.getAddresses()).active()).isFalse();
    }

    @Test
    void applyUpdateReplacesAllClientFields() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", "ACME", "a@acme.pl", "600123456", null, null));

        mapper.applyUpdate(client, new ClientUpdateRequestDTO("Anna", "Nowak", null, "anna@example.com", "700 000 000", false));

        assertThat(client.getFirstName()).isEqualTo("Anna");
        assertThat(client.getCompanyName()).isNull();
        assertThat(client.getPhoneNumber()).isEqualTo("700000000");
        assertThat(client.getIsActive()).isFalse();
    }

    @Test
    void responseHasDerivedTypeAndDisplayName() {
        Client person = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null));
        Client company = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", "ACME", "j@x.pl", "600123456", null, null));

        ClientResponseDTO personResponse = mapper.toResponse(person, person.getAddresses());
        ClientResponseDTO companyResponse = mapper.toResponse(company, company.getAddresses());

        assertThat(personResponse.type()).isEqualTo(ClientType.INDIVIDUAL);
        assertThat(personResponse.displayName()).isEqualTo("Jan Kowalski");
        assertThat(companyResponse.type()).isEqualTo(ClientType.COMPANY);
        assertThat(companyResponse.displayName()).isEqualTo("ACME");
    }
}
