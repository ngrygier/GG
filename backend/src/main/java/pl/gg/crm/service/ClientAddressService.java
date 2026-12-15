package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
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

import java.util.List;

/**
 * Adresy klienta jako pod-zasób. Adres jest zawsze wyszukiwany razem z id klienta, więc adresu innego klienta
 * nie da się odczytać ani zmienić (404). Klienta adresu nie można zmienić - ustawia go wyłącznie ten serwis.
 * Zmiany adresów wymagają {@code CLIENT_UPDATE} (to zmiana danych klienta).
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClientAddressService {

    static final String RESOURCE = "Client address";

    private final ClientRepository clientRepository;
    private final ClientAddressRepository clientAddressRepository;
    private final ClientMapper clientMapper;

    @PreAuthorize("hasAuthority('CLIENT_READ')")
    public List<ClientAddressResponseDTO> list(Integer clientId) {
        requireClientExists(clientId);
        return clientAddressRepository.findByClientIdOrderByIdAsc(clientId).stream()
                .map(clientMapper::toAddressResponse)
                .toList();
    }

    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public ClientAddressResponseDTO add(Integer clientId, @NotNull @Valid ClientAddressRequestDTO request) {
        // Blokada klienta: równoległe dodania czekają, więc liczba adresów poniżej jest aktualna.
        Client client = clientRepository.findByIdForUpdate(clientId)
                .orElseThrow(() -> new ResourceNotFoundException(ClientService.RESOURCE, clientId));
        if (clientAddressRepository.countByClientId(clientId) >= ClientCreateRequestDTO.MAX_ADDRESSES) {
            throw new BusinessRuleViolationException(ClientService.RESOURCE + " " + clientId
                    + " already has the maximum of " + ClientCreateRequestDTO.MAX_ADDRESSES + " addresses");
        }
        ClientAddress address = clientMapper.toAddressEntity(request);
        client.addAddress(address);
        return clientMapper.toAddressResponse(clientAddressRepository.save(address));
    }

    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public ClientAddressResponseDTO update(Integer clientId, Integer addressId,
                                        @NotNull @Valid ClientAddressRequestDTO request) {
        requireClientExists(clientId);
        ClientAddress address = getAddress(clientId, addressId);
        clientMapper.applyAddressUpdate(address, request);
        return clientMapper.toAddressResponse(address);
    }

    /** Usunięcie przez kolekcję klienta (orphanRemoval), żeby obie strony relacji zostały spójne. */
    @PreAuthorize("hasAuthority('CLIENT_UPDATE')")
    @Transactional
    public void delete(Integer clientId, Integer addressId) {
        Client client = getClient(clientId);
        ClientAddress address = getAddress(clientId, addressId);
        client.removeAddress(address);
    }

    private Client getClient(Integer clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException(ClientService.RESOURCE, clientId));
    }

    private void requireClientExists(Integer clientId) {
        if (!clientRepository.existsById(clientId)) {
            throw new ResourceNotFoundException(ClientService.RESOURCE, clientId);
        }
    }

    private ClientAddress getAddress(Integer clientId, Integer addressId) {
        return clientAddressRepository.findByIdAndClientId(addressId, clientId)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, addressId));
    }
}
