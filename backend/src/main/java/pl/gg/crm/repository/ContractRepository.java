package pl.gg.crm.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import pl.gg.crm.entity.Contract;

import java.util.Collection;
import java.util.List;

public interface ContractRepository extends JpaRepository<Contract, Integer>, JpaSpecificationExecutor<Contract> {

    boolean existsByContractNumber(String contractNumber);

    boolean existsByProject_Id(Integer projectId);

    boolean existsByOffer_Id(Integer offerId);

    List<Contract> findByOffer_IdIn(Collection<Integer> offerIds);
}
