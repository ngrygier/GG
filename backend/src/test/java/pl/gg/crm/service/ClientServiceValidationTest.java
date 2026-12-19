package pl.gg.crm.service;

import jakarta.validation.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.validation.beanvalidation.MethodValidationPostProcessor;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.dto.client.ClientUpdateRequestDTO;
import pl.gg.crm.mapper.ClientMapper;
import pl.gg.crm.repository.ClientAddressRepository;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.DesignerRepository;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * Serwisy walidują argumenty także wtedy, gdy wywołuje je inny moduł, a nie kontroler z {@code @Valid}.
 */
@SpringJUnitConfig(ClientServiceValidationTest.Config.class)
class ClientServiceValidationTest {

    @Configuration
    @Import({ClientService.class, ClientAddressService.class, ClientMapper.class})
    static class Config {

        @Bean
        static LocalValidatorFactoryBean validator() {
            return new LocalValidatorFactoryBean();
        }

        @Bean
        static MethodValidationPostProcessor methodValidationPostProcessor() {
            return new MethodValidationPostProcessor();
        }
    }

    @Autowired
    private ClientService clientService;

    @Autowired
    private ClientAddressService clientAddressService;

    @MockitoBean
    private ClientRepository clientRepository;

    @MockitoBean
    private DesignerRepository designerRepository;

    @MockitoBean
    private ClientAddressRepository clientAddressRepository;

    @Test
    void nullActiveIsRejectedBeforeTouchingTheDatabase() {
        assertThatThrownBy(() -> clientService.updateStatus(1, new ClientStatusRequestDTO(null)))
                .isInstanceOf(ConstraintViolationException.class);
        assertThatThrownBy(() -> clientService.update(1,
                new ClientUpdateRequestDTO(null, null, "ACME", "a@acme.pl", "600123456", null, null)))
                .isInstanceOf(ConstraintViolationException.class);
        verifyNoInteractions(clientRepository);
    }

    @Test
    void nullPageableIsRejectedBeforeTouchingTheDatabase() {
        assertThatThrownBy(() -> clientService.filterClients(null, null, null, null, null, null, null,
                null, null, null, null, null))
                .isInstanceOf(ConstraintViolationException.class);
        verifyNoInteractions(clientRepository);
    }

    @Test
    void invalidAddressIsRejected() {
        assertThatThrownBy(() -> clientAddressService.add(1, new ClientAddressRequestDTO(null, "", "1", null, "00-001", "X")))
                .isInstanceOf(ConstraintViolationException.class);
        assertThatThrownBy(() -> clientService.create(null)).isInstanceOf(ConstraintViolationException.class);
        verifyNoInteractions(clientRepository, clientAddressRepository);
    }
}
