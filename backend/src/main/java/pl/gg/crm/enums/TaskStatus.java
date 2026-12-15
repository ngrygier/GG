package pl.gg.crm.enums;

/**
 * Status zadania. W bazie zapisywany jako tekst ({@code tasks.status}), np. {@code "IN_PROGRESS"}.
 * {@code tasks.completed_at} jest ustawione dokładnie dla {@link #DONE} (CHECK w bazie).
 */
public enum TaskStatus {

    TO_DO,
    IN_PROGRESS,
    DONE
}
