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
     * Strona zadań razem z projektem w jednym zapytaniu (ManyToOne - JOIN FETCH nie psuje paginacji).
     * Przypisanych celowo nie ma w grafie: fetch join kolekcji przeniósłby paginację do pamięci (HHH90003004).
     * Doładowuje ich {@code @BatchSize} na {@link Task#getAssignees()} - jedno zapytanie na stronę, bez N+1.
     */
    @Override
    @EntityGraph(attributePaths = {"project"})
    Page<Task> findAll(Specification<Task> spec, Pageable pageable);

    /** Pojedyncze zadanie z przypisanymi i projektem - tu fetch join kolekcji niczego nie psuje. */
    @EntityGraph(attributePaths = {"assignees", "project"})
    Optional<Task> findWithDetailsById(Integer id);

    /**
     * Zadanie tylko wtedy, gdy pracownik jest wśród przypisanych - cudze zadanie wygląda jak nieistniejące.
     * Warunek jest w {@code EXISTS}, więc graf pobiera wszystkich przypisanych, nie tylko tego pracownika.
     */
    @EntityGraph(attributePaths = {"assignees", "project"})
    @Query("""
            select t from Task t
            where t.id = :id
              and exists (select a.id from t.assignees a where a.id = :employeeId)
            """)
    Optional<Task> findWithDetailsByIdAndAssignee(@Param("id") Integer id, @Param("employeeId") Integer employeeId);

    // Projekt przypisywany do zadania. Zapytanie jest tutaj, żeby nie tworzyć repozytorium modułu projektów
    // (tak jak sprawdzenia w ClientRepository).
    @Query("select p from Project p where p.id = :id")
    Optional<Project> findProjectById(@Param("id") Integer id);
}
