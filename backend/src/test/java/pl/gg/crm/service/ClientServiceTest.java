package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientDesignerDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.DesignerRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class ClientServiceTest {

    private static final Pageable DEFAULT_PAGE = PageRequest.of(0, 10, ClientService.DEFAULT_SORT);

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private DesignerRepository designerRepository;

    private ClientService service() {
        return new ClientService(clientRepository, designerRepository, new ClientMapper());
    }

    @Test
    void createSetsCreatedAtAndSavesAddressesWithClient() {
        given(clientRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        ClientResponseDTO response = service().create(new ClientCreateRequestDTO("Jan", "Kowalski", null,
                "jan@example.com", "600123456",
                List.of(new ClientAddressRequestDTO("Długa", "5", null, "00-001", "Kraków")), null, null));

        ArgumentCaptor<Client> saved = ArgumentCaptor.forClass(Client.class);
        verify(clientRepository).save(saved.capture());
        assertThat(saved.getValue().getCreatedAt()).isNotNull();
        assertThat(saved.getValue().getAddresses()).hasSize(1);
        assertThat(response.addresses()).singleElement().extracting("city").isEqualTo("Kraków");
    }

    @Test
    void getByIdThrowsNotFoundForMissingClient() {
        given(clientRepository.findWithAddressesById(5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().getById(5))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client with id 5 not found");
    }

    @Test
    void updateChangesFieldsButNotCreatedAt() {
        Client client = client(1, "Jan", "Kowalski");
        java.time.Instant createdAt = client.getCreatedAt();
        given(clientRepository.findWithAddressesById(1)).willReturn(Optional.of(client));

        ClientResponseDTO response = service().update(1,
                new ClientUpdateRequestDTO(null, null, "ACME", "biuro@acme.pl", "700 000 000", true, null));

        assertThat(response.companyName()).isEqualTo("ACME");
        assertThat(client.getPhoneNumber()).isEqualTo("700000000");
        assertThat(client.getCreatedAt()).isEqualTo(createdAt);
    }

    @Test
    void updateStatusChangesOnlyActiveFlag() {
        Client client = client(1, "Jan", "Kowalski");
        given(clientRepository.findWithAddressesById(1)).willReturn(Optional.of(client));

        ClientResponseDTO response = service().updateStatus(1, new ClientStatusRequestDTO(false));

        assertThat(response.active()).isFalse();
        assertThat(client.getIsActive()).isFalse();
        assertThat(client.getFirstName()).isEqualTo("Jan");
        assertThat(client.getEmail()).isEqualTo("jan@example.com");
    }

    @Test
    void updateStatusOfMissingClientThrowsNotFound() {
        given(clientRepository.findWithAddressesById(5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().updateStatus(5, new ClientStatusRequestDTO(true)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void filterClientsReturnsPageWithAddressesInPageOrder() {
        // Strona z pierwszego zapytania (bez adresów) w kolejności z sortowania: 2, 1.
        Client secondOnPage = client(2, "Anna", "Nowak");
        Client firstOnPage = client(1, "Jan", "Kowalski");
        Pageable pageable = PageRequest.of(1, 2, ClientService.DEFAULT_SORT);
        given(clientRepository.findAll(anySpecification(), eq(pageable)))
                .willReturn(new PageImpl<>(List.of(secondOnPage, firstOnPage), pageable, 5));
        // Drugie zapytanie zwraca tych samych klientów z adresami, ale w innej kolejności.
        Client firstLoaded = client(1, "Jan", "Kowalski");
        firstLoaded.addAddress(address(10, firstLoaded));
        Client secondLoaded = client(2, "Anna", "Nowak");
        secondLoaded.addAddress(address(20, secondLoaded));
        secondLoaded.addAddress(address(21, secondLoaded));
        given(clientRepository.findAllWithAddressesByIdIn(List.of(2, 1))).willReturn(List.of(firstLoaded, secondLoaded));

        PageResponse<ClientResponseDTO> result = noFilters(pageable);

        assertThat(result.content()).extracting(ClientResponseDTO::id).containsExactly(2, 1);
        assertThat(result.content().get(0).addresses()).extracting("id").containsExactly(20, 21);
        assertThat(result.content().get(1).addresses()).extracting("id").containsExactly(10);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(2);
        assertThat(result.totalElements()).isEqualTo(5);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.hasNext()).isTrue();
        assertThat(result.hasPrevious()).isTrue();
    }

    @Test
    void filterClientsPassesPageableToRepository() {
        Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "lastName").and(Sort.by("id")));
        given(clientRepository.findAll(anySpecification(), any(Pageable.class))).willReturn(Page.empty(pageable));

        noFilters(pageable);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(clientRepository).findAll(anySpecification(), captor.capture());
        assertThat(captor.getValue()).isEqualTo(pageable);
    }

    @Test
    void filterClientsWithEmptyPageSkipsAddressQuery() {
        Pageable pageable = PageRequest.of(3, 10, ClientService.DEFAULT_SORT);
        given(clientRepository.findAll(anySpecification(), eq(pageable)))
                .willReturn(new PageImpl<>(List.of(), pageable, 4));

        PageResponse<ClientResponseDTO> result = noFilters(pageable);

        assertThat(result.content()).isEmpty();
        assertThat(result.totalElements()).isEqualTo(4);
        verify(clientRepository, never()).findAllWithAddressesByIdIn(any());
    }

    @Test
    void filterClientsKeepsClientMissingFromAddressQuery() {
        // Klient usunięty między zapytaniami - zostaje na stronie z danymi z pierwszego zapytania.
        Client onPage = client(1, "Jan", "Kowalski");
        Pageable pageable = PageRequest.of(0, 10, ClientService.DEFAULT_SORT);
        given(clientRepository.findAll(anySpecification(), eq(pageable)))
                .willReturn(new PageImpl<>(List.of(onPage), pageable, 1));
        given(clientRepository.findAllWithAddressesByIdIn(List.of(1))).willReturn(List.of());

        PageResponse<ClientResponseDTO> result = noFilters(pageable);

        assertThat(result.content()).singleElement().satisfies(client -> {
            assertThat(client.id()).isEqualTo(1);
            assertThat(client.addresses()).isEmpty();
        });
    }

    @Test
    void filterClientsRejectsInvertedDateRange() {
        assertThatThrownBy(() -> service().filterClients(null, null, null, null, null, null, null, null,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 1, 1), null, null, DEFAULT_PAGE))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("createdFrom must not be after createdTo");
        verifyNoInteractions(clientRepository);
    }

    @Test
    void filterClientsRejectsDatesOutsideSupportedRange() {
        assertThatThrownBy(() -> service().filterClients(null, null, null, null, null, null, null, null,
                LocalDate.of(1800, 1, 1), null, null, null, DEFAULT_PAGE))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().filterClients(null, null, null, null, null, null, null, null,
                null, LocalDate.MAX, null, null, DEFAULT_PAGE))
                .isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(clientRepository);
    }

    @Test
    void deleteIsBlockedByRelatedBusinessData() {
        Client client = client(1, "Jan", "Kowalski");
        given(clientRepository.findById(1)).willReturn(Optional.of(client));
        given(clientRepository.hasOffers(1)).willReturn(true);
        given(clientRepository.hasProjects(1)).willReturn(false);
        given(clientRepository.hasDesignerCommissions(1)).willReturn(true);

        assertThatThrownBy(() -> service().delete(1))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Client 1 cannot be deleted because it has related offers, designer commissions");
        verify(clientRepository, never()).delete(any(Client.class));
    }

    @Test
    void deleteRemovesClientWithoutRelatedData() {
        Client client = client(1, "Jan", "Kowalski");
        given(clientRepository.findById(1)).willReturn(Optional.of(client));

        service().delete(1);

        verify(clientRepository).delete(client);
        verify(clientRepository).flush();
    }

    @Test
    void deleteMissingClientThrowsNotFound() {
        given(clientRepository.findById(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().delete(1)).isInstanceOf(ResourceNotFoundException.class);
        verify(clientRepository, never()).hasOffers(any(Integer.class));
    }

    // ---------- Designer ----------

    @Test
    void createLinksDesignerWhoIntroducedClient() {
        given(designerRepository.findById(3)).willReturn(Optional.of(designer(3)));
        given(clientRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        ClientResponseDTO response = service().create(new ClientCreateRequestDTO("Jan", "Kowalski", null,
                "jan@example.com", "600123456", null, null, 3));

        assertThat(response.designer()).isEqualTo(new ClientDesignerDTO(3, "Anna", "Projektant", null, "Anna Projektant"));
    }

    @Test
    void createWithoutDesignerLeavesItEmpty() {
        given(clientRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        ClientResponseDTO response = service().create(new ClientCreateRequestDTO("Jan", "Kowalski", null,
                "jan@example.com", "600123456", null, null, null));

        assertThat(response.designer()).isNull();
        verifyNoInteractions(designerRepository);
    }

    @Test
    void createWithUnknownDesignerThrowsNotFound() {
        given(designerRepository.findById(99)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().create(new ClientCreateRequestDTO("Jan", "Kowalski", null,
                "jan@example.com", "600123456", null, null, 99)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Designer with id 99 not found");
        verify(clientRepository, never()).save(any());
    }

    @Test
    void updateChangesAndClearsDesigner() {
        Client client = client(1, "Jan", "Kowalski");
        client.setDesigner(designer(3));
        given(clientRepository.findWithAddressesById(1)).willReturn(Optional.of(client));
        given(designerRepository.findById(4)).willReturn(Optional.of(designer(4)));

        assertThat(service().update(1, new ClientUpdateRequestDTO("Jan", "Kowalski", null, "jan@example.com",
                "600123456", true, 4)).designer().id()).isEqualTo(4);
        assertThat(service().update(1, new ClientUpdateRequestDTO("Jan", "Kowalski", null, "jan@example.com",
                "600123456", true, null)).designer()).isNull();
        assertThat(client.getDesigner()).isNull();
    }

    @Test
    void updateWithUnknownDesignerThrowsNotFoundAndLeavesClientUnchanged() {
        Client client = client(1, "Jan", "Kowalski");
        client.setDesigner(designer(3));
        given(clientRepository.findWithAddressesById(1)).willReturn(Optional.of(client));
        given(designerRepository.findById(99)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().update(1, new ClientUpdateRequestDTO(null, null, "ACME", "biuro@acme.pl",
                "700 000 000", true, 99)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Designer with id 99 not found");
        assertThat(client.getCompanyName()).isNull();
        assertThat(client.getDesigner().getId()).isEqualTo(3);
    }

    @Test
    void filterClientsByDesignerReturnsDesignerFromSecondQuery() {
        // Projektant przychodzi z drugiego zapytania (razem z adresami), tak jak adresy w liście z paginacją.
        Client onPage = client(1, "Jan", "Kowalski");
        given(clientRepository.findAll(anySpecification(), eq(DEFAULT_PAGE)))
                .willReturn(new PageImpl<>(List.of(onPage), DEFAULT_PAGE, 1));
        Client loaded = client(1, "Jan", "Kowalski");
        loaded.setDesigner(designer(3));
        given(clientRepository.findAllWithAddressesByIdIn(List.of(1))).willReturn(List.of(loaded));

        PageResponse<ClientResponseDTO> result = service().filterClients(null, null, null, null, null, null, null,
                null, null, null, null, 3, DEFAULT_PAGE);

        assertThat(result.content()).singleElement().extracting(ClientResponseDTO::designer)
                .isEqualTo(new ClientDesignerDTO(3, "Anna", "Projektant", null, "Anna Projektant"));
    }

    private static Designer designer(int id) {
        Designer designer = new Designer();
        designer.setId(id);
        designer.setFirstName("Anna");
        designer.setLastName("Projektant");
        return designer;
    }

    private PageResponse<ClientResponseDTO> noFilters(Pageable pageable) {
        return service().filterClients(null, null, null, null, null, null, null, null, null, null, null, null, pageable);
    }

    @SuppressWarnings("unchecked")
    private static Specification<Client> anySpecification() {
        return any(Specification.class);
    }

    private static Client client(int id, String firstName, String lastName) {
        Client client = new Client();
        client.setId(id);
        client.setFirstName(firstName);
        client.setLastName(lastName);
        client.setEmail(firstName.toLowerCase() + "@example.com");
        client.setPhoneNumber("600123456");
        client.setCreatedAt(java.time.Instant.parse("2026-01-01T00:00:00Z"));
        return client;
    }

    private static ClientAddress address(int id, Client client) {
        ClientAddress address = new ClientAddress();
        address.setId(id);
        address.setClient(client);
        address.setStreet("Długa");
        address.setBuildingNumber("5");
        address.setPostalCode("00-001");
        address.setCity("Kraków");
        return address;
    }
}
