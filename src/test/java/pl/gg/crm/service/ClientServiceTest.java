package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.dto.PageResponse;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.dto.client.ClientFilter;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientAddressRepository;
import pl.gg.crm.repository.ClientRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class ClientServiceTest {

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private ClientAddressRepository clientAddressRepository;

    private ClientService service() {
        return new ClientService(clientRepository, clientAddressRepository, new ClientMapper());
    }

    @Test
    void createSetsCreatedAtAndSavesAddressesWithClient() {
        given(clientRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        ClientResponseDTO response = service().create(new ClientCreateRequestDTO("Jan", "Kowalski", null,
                "jan@example.com", "600123456",
                List.of(new ClientAddressRequestDTO("Długa", "5", null, "00-001", "Kraków")), null));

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
                new ClientUpdateRequestDTO(null, null, "ACME", "biuro@acme.pl", "700 000 000", true));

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
    void findLoadsAddressesOfWholePageInOneQuery() {
        Client first = client(1, "Jan", "Kowalski");
        Client second = client(2, "Anna", "Nowak");
        ClientAddress address = address(10, first);
        Pageable pageable = PageRequest.of(0, 20);
        given(clientRepository.findAll(anySpecification(), eq(pageable))).willReturn(new PageImpl<>(List.of(first, second), pageable, 2));
        given(clientAddressRepository.findByClientIdInOrderByIdAsc(List.of(1, 2))).willReturn(List.of(address));

        PageResponse<ClientResponseDTO> page = service().find(ClientFilter.empty(), pageable);

        assertThat(page.totalElements()).isEqualTo(2);
        assertThat(page.content().get(0).addresses()).hasSize(1);
        assertThat(page.content().get(1).addresses()).isEmpty();
        verify(clientAddressRepository, times(1)).findByClientIdInOrderByIdAsc(any());
    }

    @Test
    void findOnEmptyPageSkipsAddressQuery() {
        Pageable pageable = PageRequest.of(3, 20);
        given(clientRepository.findAll(anySpecification(), eq(pageable))).willReturn(new PageImpl<>(List.of(), pageable, 0));

        assertThat(service().find(ClientFilter.empty(), pageable).content()).isEmpty();
        verifyNoInteractions(clientAddressRepository);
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
