package pl.gg.crm.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.gg.crm.entity.Contract;

public interface ContractRepository extends JpaRepository<Contract, Integer> {

    boolean existsByContractNumber(String contractNumber);

    boolean existsByProject_Id(Integer projectId);

    boolean existsByOffer_Id(Integer offerId);
}
