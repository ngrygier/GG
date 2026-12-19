package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientAddressResponseDTO;
import pl.gg.crm.dto.client.ClientCreateRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientAddressRepository;
import pl.gg.crm.repository.ClientRepository;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ClientAddressServiceTest {

    private static final ClientAddressRequestDTO REQUEST =
            new ClientAddressRequestDTO(null, " Polna ", "1", "", "00-950", "Warszawa");

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private ClientAddressRepository clientAddressRepository;

    private ClientAddressService service() {
        return new ClientAddressService(clientRepository, clientAddressRepository, new ClientMapper());
    }

    @Test
    void addLinksAddressToClient() {
        Client client = client(1);
        given(clientRepository.findByIdForUpdate(1)).willReturn(Optional.of(client));
        given(clientAddressRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        ClientAddressResponseDTO response = service().add(1, REQUEST);

        assertThat(response.street()).isEqualTo("Polna");
        assertThat(response.apartmentNumber()).isNull();
        assertThat(client.getAddresses()).singleElement()
                .satisfies(address -> assertThat(address.getClient()).isSameAs(client));
    }

    @Test
    void addAboveAddressLimitIsConflict() {
        given(clientRepository.findByIdForUpdate(1)).willReturn(Optional.of(client(1)));
        given(clientAddressRepository.countByClientId(1)).willReturn((long) ClientCreateRequestDTO.MAX_ADDRESSES);

        assertThatThrownBy(() -> service().add(1, REQUEST))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Client 1 already has the maximum of 10 addresses");
        verify(clientAddressRepository, never()).save(any());
    }

    @Test
    void addToMissingClientThrowsNotFound() {
        given(clientRepository.findByIdForUpdate(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().add(1, REQUEST))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client with id 1 not found");
        verify(clientAddressRepository, never()).save(any());
    }

    @Test
    void addressOfAnotherClientIsNotFound() {
        given(clientRepository.existsById(1)).willReturn(true);
        given(clientAddressRepository.findByIdAndClientId(99, 1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().update(1, 99, REQUEST))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client address with id 99 not found");
    }

    @Test
    void listOfMissingClientIsNotFound() {
        given(clientRepository.existsById(7)).willReturn(false);

        assertThatThrownBy(() -> service().list(7)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesAddressFromClientCollection() {
        Client client = client(1);
        ClientAddress address = new ClientMapper().toAddressEntity(REQUEST);
        client.addAddress(address);
        given(clientRepository.findById(1)).willReturn(Optional.of(client));
        given(clientAddressRepository.findByIdAndClientId(10, 1)).willReturn(Optional.of(address));

        service().delete(1, 10);

        assertThat(client.getAddresses()).isEmpty();
    }

    private static Client client(int id) {
        Client client = new Client();
        client.setId(id);
        return client;
    }
}
