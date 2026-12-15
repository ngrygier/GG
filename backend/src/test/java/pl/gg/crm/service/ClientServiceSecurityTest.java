package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.DesignerRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

/**
 * Uprawnienia na metodach {@link ClientService} ({@code CLIENT_READ/CREATE/UPDATE/DELETE} z enumu {@code Permission}).
 */
@SpringJUnitConfig(ClientServiceSecurityTest.Config.class)
class ClientServiceSecurityTest {

    @Configuration
    @EnableMethodSecurity
    @Import({ClientService.class, ClientMapper.class})
    static class Config {
    }

    @Autowired
    private ClientService clientService;

    @MockitoBean
    private ClientRepository clientRepository;

    @MockitoBean
    private DesignerRepository designerRepository;

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void readPermissionAllowsReadingOnly() {
        given(clientRepository.findAll(any(Specification.class), any(Sort.class))).willReturn(List.of());

        assertThatCode(() -> clientService.filterClients(null, null, null, null, null, null, null, null, null, null, null, null)).doesNotThrowAnyException();
        assertThatThrownBy(() -> clientService.delete(1)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> clientService.create(null)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> clientService.update(1, update())).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> clientService.updateStatus(1, new ClientStatusRequestDTO(false)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(authorities = {"TASK_READ", "PROJECT_READ", "TASK_UPDATE"})
    void productionWorkerPermissionsDoNotGrantClientAccess() {
        assertThatThrownBy(() -> clientService.getById(1)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> clientService.filterClients(null, null, null, null, null, null, null, null, null, null, null, null)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void roleWithoutPermissionIsDenied() {
        assertThatThrownBy(() -> clientService.getById(1)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(authorities = "CLIENT_DELETE")
    void deletePermissionAllowsDelete() {
        given(clientRepository.findById(1)).willReturn(Optional.empty());

        // Przechodzi przez @PreAuthorize i dochodzi do logiki (404 zamiast 403).
        assertThatThrownBy(() -> clientService.delete(1))
                .isInstanceOf(pl.gg.crm.exception.ResourceNotFoundException.class);
    }

    @Test
    @WithMockUser(authorities = "CLIENT_UPDATE")
    void updatePermissionAllowsUpdate() {
        given(clientRepository.findWithAddressesById(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> clientService.update(1, update()))
                .isInstanceOf(pl.gg.crm.exception.ResourceNotFoundException.class);
        assertThatThrownBy(() -> clientService.updateStatus(1, new ClientStatusRequestDTO(false)))
                .isInstanceOf(pl.gg.crm.exception.ResourceNotFoundException.class);
    }

    private static ClientUpdateRequestDTO update() {
        return new ClientUpdateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", true, null);
    }
}
