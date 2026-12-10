package pl.gg.crm.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.enums.EmployeeRole;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeRepository
        extends JpaRepository<Employee, Integer>,
        JpaSpecificationExecutor<Employee> {

    boolean existsByUser_Id(Integer userId);

    /** Profil pracownika konta użytkownika (id użytkownika to {@code sub} z JWT, nie id pracownika). */
    Optional<Employee> findByUser_Id(Integer userId);

    /**
     * Loads an employee and locks its row until the end of the transaction,
     * so its position cannot change concurrently (used when deleting).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Employee e where e.id = :id")
    Optional<Employee> findByIdForUpdate(@Param("id") Integer id);

    /**
     * Loads and locks all employees with the given position. Used by the last-owner check,
     * so two concurrent demotions cannot both pass and leave the company without an owner.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Employee e where e.position = :position")
    List<Employee> findAllByPositionForUpdate(@Param("position") EmployeeRole position);
}
