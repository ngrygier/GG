package pl.gg.crm.repository.specification;

import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Task;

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

    /** {@code false} = TODO, {@code true} = DONE. */
    public static Specification<Task> hasCompleted(boolean completed) {
        return (root, query, cb) -> cb.equal(root.get("completed"), completed);
    }

    /** Zadania przypisane do pracownika (porównanie klucza obcego, bez JOIN). */
    public static Specification<Task> assignedTo(Integer employeeId) {
        return (root, query, cb) -> cb.equal(root.get("assignedTo").get("id"), employeeId);
    }
}
