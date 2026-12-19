package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientAddressRepository;
import pl.gg.crm.repository.ClientRepository;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Odczyt adresów wymaga {@code CLIENT_READ}, a ich zmiany {@code CLIENT_UPDATE}.
 */
@SpringJUnitConfig(ClientAddressServiceSecurityTest.Config.class)
class ClientAddressServiceSecurityTest {

    private static final ClientAddressRequestDTO REQUEST =
            new ClientAddressRequestDTO(null, "Polna", "1", null, "00-950", "Warszawa");

    @Configuration
    @EnableMethodSecurity
    @Import({ClientAddressService.class, ClientMapper.class})
    static class Config {
    }

    @Autowired
    private ClientAddressService service;

    @MockitoBean
    private ClientRepository clientRepository;

    @MockitoBean
    private ClientAddressRepository clientAddressRepository;

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void readPermissionDoesNotAllowChanges() {
        assertThatThrownBy(() -> service.list(1)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.add(1, REQUEST)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> service.update(1, 1, REQUEST)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> service.delete(1, 1)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(authorities = "CLIENT_UPDATE")
    void updatePermissionAllowsChanges() {
        // Przechodzi przez @PreAuthorize i dochodzi do logiki (404, bo klient nie istnieje).
        assertThatThrownBy(() -> service.add(1, REQUEST)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(1, 1)).isInstanceOf(ResourceNotFoundException.class);
    }
}
