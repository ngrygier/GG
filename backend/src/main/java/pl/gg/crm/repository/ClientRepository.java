package pl.gg.crm.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.gg.crm.entity.Client;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ClientRepository extends JpaRepository<Client, Integer>, JpaSpecificationExecutor<Client> {

    /**
     * Klienci o podanych {@code id} razem z adresami i projektantem w jednym zapytaniu (JOIN FETCH) - drugi krok
     * listy z paginacją. Strona klientów jest pobierana osobno przez {@code findAll(spec, pageable)} bez adresów, bo
     * paginacja razem z JOIN FETCH kolekcji odbywałaby się w pamięci (HHH90003004). Kolejność wyniku nie jest
     * gwarantowana.
     */
    @EntityGraph(attributePaths = {"addresses", "designer"})
    List<Client> findAllWithAddressesByIdIn(Collection<Integer> ids);

    /** Klient razem z adresami i projektantem w jednym zapytaniu (JOIN FETCH). */
    @EntityGraph(attributePaths = {"addresses", "designer"})
    Optional<Client> findWithAddressesById(Integer id);

    /**
     * Klient z blokadą wiersza ({@code SELECT ... FOR UPDATE}) do końca transakcji. Serializuje równoległe
     * dodawanie adresów, żeby limit adresów nie dał się przekroczyć.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Client c where c.id = :id")
    Optional<Client> findByIdForUpdate(@Param("id") Integer id);

    // Data aktywności klienta (ClientActivityService). Pojedyncze, warunkowe UPDATE-y - wynik nie zależy od tego, co
    // jest w pamięci. flushAutomatically: zmiana przypisania projektu musi być w bazie przed sprawdzeniem NOT EXISTS.

    /** Ustawia datę aktywności, tylko jeśli klient jeszcze jej nie ma. Zwraca liczbę zmienionych wierszy (0 lub 1). */
    @Modifying(flushAutomatically = true)
    @Query(value = "UPDATE clients SET active_since = :now WHERE client_id = :clientId AND active_since IS NULL",
            nativeQuery = true)
    int markActiveSinceIfAbsent(@Param("clientId") Integer clientId, @Param("now") Instant now);

    /** Zeruje datę aktywności, jeśli klient nie ma już żadnego projektu. Zwraca liczbę zmienionych wierszy (0 lub 1). */
    @Modifying(flushAutomatically = true)
    @Query(value = "UPDATE clients SET active_since = NULL WHERE client_id = :clientId AND active_since IS NOT NULL"
            + " AND NOT EXISTS (SELECT 1 FROM projects p WHERE p.client_id = :clientId)", nativeQuery = true)
    int clearActiveSinceIfNoProjects(@Param("clientId") Integer clientId);

    // Sprawdzenia przed usunięciem klienta. Zapytania są tutaj, żeby nie tworzyć repozytoriów modułów ofert/projektów.

    @Query("select case when count(o) > 0 then true else false end from Offer o where o.client.id = :clientId")
    boolean hasOffers(@Param("clientId") Integer clientId);

    @Query("select case when count(p) > 0 then true else false end from Project p where p.client.id = :clientId")
    boolean hasProjects(@Param("clientId") Integer clientId);

    @Query("select case when count(c) > 0 then true else false end from DesignerCommission c where c.client.id = :clientId")
    boolean hasDesignerCommissions(@Param("clientId") Integer clientId);
}
