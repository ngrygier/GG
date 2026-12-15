package pl.gg.crm.repository.specification;

import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Task;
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

    /** Zadania przypisane do pracownika (porównanie klucza obcego, bez JOIN). */
    public static Specification<Task> assignedTo(Integer employeeId) {
        return (root, query, cb) -> cb.equal(root.get("assignedTo").get("id"), employeeId);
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
