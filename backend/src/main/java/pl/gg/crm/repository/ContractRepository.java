package pl.gg.crm.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.gg.crm.entity.Contract;

import java.util.Optional;

public interface ContractRepository extends JpaRepository<Contract, Integer> {

    boolean existsByContractNumber(String contractNumber);

    boolean existsByProject_Id(Integer projectId);

    boolean existsByOffer_Id(Integer offerId);

    /**
     * Umowa z blokadą wiersza ({@code SELECT ... FOR UPDATE}) do końca transakcji. Dzięki niej z jednej umowy nie
     * powstaną równolegle dwa projekty, a równoczesna edycja umowy nie nadpisze jej nowego projektu.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Contract c where c.id = :id")
    Optional<Contract> findByIdForUpdate(@Param("id") Integer id);
}
