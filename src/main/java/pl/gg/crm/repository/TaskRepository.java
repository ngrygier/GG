package pl.gg.crm.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.Task;

import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Integer>, JpaSpecificationExecutor<Task> {

    /**
     * Strona zadań razem z pracownikiem i projektem w jednym zapytaniu - bez N+1. Obie relacje to ManyToOne,
     * więc JOIN FETCH nie psuje paginacji (zapytanie liczące jest osobne i bez dociągania).
     */
    @Override
    @EntityGraph(attributePaths = {"assignedTo", "project"})
    Page<Task> findAll(Specification<Task> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"assignedTo", "project"})
    Optional<Task> findWithDetailsById(Integer id);

    /** Zadanie tylko wtedy, gdy jest przypisane do tego pracownika - cudze zadanie wygląda jak nieistniejące. */
    @EntityGraph(attributePaths = {"assignedTo", "project"})
    Optional<Task> findWithDetailsByIdAndAssignedTo_Id(Integer id, Integer employeeId);

    // Projekt przypisywany do zadania. Zapytanie jest tutaj, żeby nie tworzyć repozytorium modułu projektów
    // (tak jak sprawdzenia w ClientRepository).
    @Query("select p from Project p where p.id = :id")
    Optional<Project> findProjectById(@Param("id") Integer id);
}
