package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Task;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.enums.TaskStatus;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

/**
 * Warunki filtrowania zadań. Łączy je AND {@code TaskService}; puste kryteria nie dodają warunku.
 */
public final class TaskSpecifications {

    private TaskSpecifications() {
    }

    /** Fragment nazwy zadania, bez rozróżniania wielkości liter. */
    public static Specification<Task> nameContains(String value) {
        return (root, query, cb) -> LikePatterns.containsIgnoreCase(cb, root.get("name"), value);
    }

    /** Zadania w jednym z podanych statusów ({@code status IN (...)}); zbiór nie może być pusty. */
    public static Specification<Task> hasStatusIn(Collection<TaskStatus> statuses) {
        List<TaskStatus> values = List.copyOf(statuses);
        return (root, query, cb) -> root.get("status").in(values);
    }

    /**
     * Zadania, wśród których przypisanych jest pracownik. Skorelowane {@code EXISTS} zamiast JOIN w zapytaniu
     * głównym: zadanie z kilkoma przypisanymi zostaje jednym wierszem, więc strona i licznik paginacji się zgadzają.
     */
    public static Specification<Task> assignedTo(Integer employeeId) {
        return (root, query, cb) -> {
            Subquery<Integer> subquery = query.subquery(Integer.class);
            Join<Task, Employee> assignee = subquery.correlate(root).join("assignees");
            subquery.select(assignee.get("id"))
                    .where(cb.equal(assignee.get("id"), employeeId));
            return cb.exists(subquery);
        };
    }

    /**
     * Zadania, wśród których przypisanych nie ma żadnego właściciela ({@link EmployeeRole#OWNER}). Skorelowane
     * {@code NOT EXISTS}, jak w {@link #assignedTo}; zadanie bez przypisanych spełnia warunek.
     */
    public static Specification<Task> noOwnerAssigned() {
        return (root, query, cb) -> {
            Subquery<Integer> subquery = query.subquery(Integer.class);
            Join<Task, Employee> assignee = subquery.correlate(root).join("assignees");
            subquery.select(assignee.get("id"))
                    .where(cb.equal(assignee.get("position"), EmployeeRole.OWNER));
            return cb.not(cb.exists(subquery));
        };
    }

    /** Zadania w projekcie (porównanie klucza obcego, bez JOIN). */
    public static Specification<Task> inProject(Integer projectId) {
        return (root, query, cb) -> cb.equal(root.get("project").get("id"), projectId);
    }

    /**
     * Termin tego dnia lub później (dzień w strefie Europe/Warsaw). Zadania bez terminu nie spełniają warunku,
     * więc znikają z wyników, gdy podano którąkolwiek granicę terminu.
     */
    public static Specification<Task> deadlineFrom(LocalDate date) {
        return DayRanges.onOrAfter("deadline", date);
    }

    /** Termin tego dnia lub wcześniej (włącznie z całym dniem). Zadania bez terminu nie spełniają warunku. */
    public static Specification<Task> deadlineTo(LocalDate date) {
        return DayRanges.onOrBefore("deadline", date);
    }

    /** Utworzone tego dnia lub później (dzień w strefie Europe/Warsaw). */
    public static Specification<Task> createdFrom(LocalDate date) {
        return DayRanges.onOrAfter("createdAt", date);
    }

    /** Utworzone tego dnia lub wcześniej (włącznie z całym dniem). */
    public static Specification<Task> createdTo(LocalDate date) {
        return DayRanges.onOrBefore("createdAt", date);
    }
}
