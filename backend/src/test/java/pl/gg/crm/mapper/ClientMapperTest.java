package pl.gg.crm.mapper;

import org.junit.jupiter.api.Test;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientDesignerDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.enums.ClientType;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ClientMapperTest {

    private final ClientMapper mapper = new ClientMapper();

    @Test
    void toEntityNormalizesInputAndLinksAddresses() {
        ClientCreateRequestDTO request = new ClientCreateRequestDTO(" Jan ", " Kowalski ", "  ", " Jan@Example.COM ",
                "+48 600-123-456",
                List.of(new ClientAddressRequestDTO(" Magazyn ", " Długa ", " 5 ", " ", " 00-001 ", " Kraków ")), null, null);

        Client client = mapper.toEntity(request);

        assertThat(client.getFirstName()).isEqualTo("Jan");
        assertThat(client.getLastName()).isEqualTo("Kowalski");
        assertThat(client.getCompanyName()).isNull();
        assertThat(client.getEmail()).isEqualTo("jan@example.com");
        assertThat(client.getPhoneNumber()).isEqualTo("+48600123456");
        assertThat(client.getAddresses()).singleElement().satisfies(address -> {
            assertThat(address.getClient()).isSameAs(client);
            assertThat(address.getLabel()).isEqualTo("Magazyn");
            assertThat(address.getStreet()).isEqualTo("Długa");
            assertThat(address.getApartmentNumber()).isNull();
            assertThat(address.getCity()).isEqualTo("Kraków");
        });
    }

    @Test
    void blankAddressLabelIsStoredAsNullAndReturnedInResponse() {
        ClientAddress address = mapper.toAddressEntity(new ClientAddressRequestDTO("  ", "Długa", "5", null, "00-001", "Kraków"));
        assertThat(address.getLabel()).isNull();

        mapper.applyAddressUpdate(address, new ClientAddressRequestDTO(" Biuro ", "Długa", "5", null, "00-001", "Kraków"));
        assertThat(mapper.toAddressResponse(address).label()).isEqualTo("Biuro");
    }

    @Test
    void toEntityWithoutAddressesGivesEmptyList() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null, null));
        assertThat(client.getAddresses()).isEmpty();
    }

    @Test
    void blankCompanyNameFromDatabaseMeansIndividual() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null, null));
        client.setCompanyName("  ");

        ClientResponseDTO response = mapper.toResponse(client, client.getAddresses());

        assertThat(response.type()).isEqualTo(ClientType.INDIVIDUAL);
        assertThat(response.displayName()).isEqualTo("Jan Kowalski");
    }

    @Test
    void newClientIsActiveUnlessStatedOtherwise() {
        Client defaulted = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null, null));
        Client inactive = mapper.toEntity(new ClientCreateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, false, null));

        assertThat(defaulted.getIsActive()).isTrue();
        assertThat(inactive.getIsActive()).isFalse();
        assertThat(mapper.toResponse(inactive, inactive.getAddresses()).active()).isFalse();
    }

    @Test
    void applyUpdateReplacesAllClientFields() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", "ACME", "a@acme.pl", "600123456", null, null, null));

        mapper.applyUpdate(client, new ClientUpdateRequestDTO("Anna", "Nowak", null, "anna@example.com", "700 000 000", false, null));

        assertThat(client.getFirstName()).isEqualTo("Anna");
        assertThat(client.getCompanyName()).isNull();
        assertThat(client.getPhoneNumber()).isEqualTo("700000000");
        assertThat(client.getIsActive()).isFalse();
    }

    @Test
    void responseHasDerivedTypeAndDisplayName() {
        Client person = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null, null));
        Client company = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", "ACME", "j@x.pl", "600123456", null, null, null));

        ClientResponseDTO personResponse = mapper.toResponse(person, person.getAddresses());
        ClientResponseDTO companyResponse = mapper.toResponse(company, company.getAddresses());

        assertThat(personResponse.type()).isEqualTo(ClientType.INDIVIDUAL);
        assertThat(personResponse.displayName()).isEqualTo("Jan Kowalski");
        assertThat(companyResponse.type()).isEqualTo(ClientType.COMPANY);
        assertThat(companyResponse.displayName()).isEqualTo("ACME");
    }

    @Test
    void responseHasActiveSinceOnlyWhenClientHasProjects() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null, null));
        assertThat(mapper.toResponse(client, client.getAddresses()).activeSince()).isNull();

        // activeSince zapisuje tylko baza (ClientActivityService), encja nie ma settera
        Instant since = Instant.parse("2026-03-01T09:00:00Z");
        ReflectionTestUtils.setField(client, "activeSince", since);
        assertThat(mapper.toResponse(client, client.getAddresses()).activeSince()).isEqualTo(since);
    }

    @Test
    void responseHasDesignerWhenSet() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null, null));
        Designer designer = new Designer();
        designer.setId(3);
        designer.setFirstName("Anna");
        designer.setLastName("Projektant");
        designer.setCompanyName("Studio AN");

        assertThat(mapper.toResponse(client, client.getAddresses()).designer()).isNull();

        client.setDesigner(designer);
        assertThat(mapper.toResponse(client, client.getAddresses()).designer())
                .isEqualTo(new ClientDesignerDTO(3, "Anna", "Projektant", "Studio AN", "Studio AN"));

        designer.setCompanyName(null);
        assertThat(mapper.toResponse(client, client.getAddresses()).designer().displayName()).isEqualTo("Anna Projektant");
    }

    @Test
    void companyOnlyDesignerHasNullNamesInJson() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO("Jan", "Kowalski", null, "j@x.pl", "600123456", null, null, null));
        Designer designer = new Designer();
        designer.setId(3);
        designer.setCompanyName("Studio AN");
        client.setDesigner(designer);

        JsonNode json = new ObjectMapper().valueToTree(mapper.toResponse(client, client.getAddresses()).designer());

        assertThat(json.has("firstName")).isTrue();
        assertThat(json.get("firstName").isNull()).isTrue();
        assertThat(json.has("lastName")).isTrue();
        assertThat(json.get("lastName").isNull()).isTrue();
        assertThat(json.get("displayName").asString()).isEqualTo("Studio AN");
    }

    @Test
    void optionalFieldsWithOnlyInvisibleCharactersBecomeNull() {
        Client client = mapper.toEntity(new ClientCreateRequestDTO(
                "Jan", "\u2003Kowalski\u0001", "\u0001", "j@x.pl", "600123456", null, null, null));

        assertThat(client.getLastName()).isEqualTo("Kowalski");
        assertThat(client.getCompanyName()).isNull();
    }
}
