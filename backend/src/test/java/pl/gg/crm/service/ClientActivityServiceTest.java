package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pl.gg.crm.entity.Client;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class ClientActivityServiceTest {

    @Mock
    private ClientRepository clientRepository;

    @InjectMocks
    private ClientActivityService service;

    @Test
    void locksClientsInAscendingIdOrderSkippingNullsAndDuplicates() {
        given(clientRepository.findByIdForUpdate(anyInt())).willReturn(Optional.of(new Client()));

        service.lockClients(8, null, 5, 8);

        InOrder order = inOrder(clientRepository);
        order.verify(clientRepository).findByIdForUpdate(5);
        order.verify(clientRepository).findByIdForUpdate(8);
        order.verifyNoMoreInteractions();
    }

    @Test
    void lockingMissingClientIsNotFound() {
        given(clientRepository.findByIdForUpdate(9)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service.lockClients(9))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client with id 9 not found");
    }

    @Test
    void movedProjectSetsDateOfNewClientAndClearsOldClientWithoutProjects() {
        Instant before = Instant.now().truncatedTo(ChronoUnit.MICROS);

        service.projectMoved(5, 8);

        verify(clientRepository).markActiveSinceIfAbsent(eq(8), argThat(now -> !now.isBefore(before)
                && now.equals(now.truncatedTo(ChronoUnit.MICROS))));
        verify(clientRepository).clearActiveSinceIfNoProjects(5);
        verify(clientRepository, never()).markActiveSinceIfAbsent(eq(5), any());
        verify(clientRepository, never()).clearActiveSinceIfNoProjects(8);
    }

    @Test
    void projectMovedToTheSameClientChangesNothing() {
        service.projectMoved(5, 5);

        verifyNoInteractions(clientRepository);
    }

    @Test
    void assignedAndUnassignedDelegateToConditionalUpdates() {
        service.projectAssigned(3);
        service.projectUnassigned(4);

        verify(clientRepository).markActiveSinceIfAbsent(eq(3), any());
        verify(clientRepository).clearActiveSinceIfNoProjects(4);
    }
}
