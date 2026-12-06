package pl.gg.crm.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.gg.crm.entity.ClientAddress;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ClientAddressRepository extends JpaRepository<ClientAddress, Integer> {

    /** Adresy wielu klientów jednym zapytaniem - do list stronicowanych (bez N+1). */
    List<ClientAddress> findByClientIdInOrderByIdAsc(Collection<Integer> clientIds);

    List<ClientAddress> findByClientIdOrderByIdAsc(Integer clientId);

    long countByClientId(Integer clientId);

    /** Adres tylko w obrębie wskazanego klienta - adres innego klienta jest traktowany jak nieistniejący. */
    Optional<ClientAddress> findByIdAndClientId(Integer id, Integer clientId);
}
