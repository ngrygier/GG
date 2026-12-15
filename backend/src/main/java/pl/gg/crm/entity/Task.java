package pl.gg.crm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.Objects;

@Getter
@Setter
@Entity
@Table(name = "tasks")
public class Task {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "tasks_id_gen")
    @SequenceGenerator(name = "tasks_id_gen", sequenceName = "tasks_task_id_seq", allocationSize = 1)
    @Column(name = "task_id", nullable = false)
    private Integer id;

    /** Opcjonalny. Projektu z zadaniami nie da się usunąć (FK bez kaskady). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    /**
     * Nullable tylko po usunięciu pracownika (SET NULL, migracja V3). API wymaga pracownika przy tworzeniu i edycji.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.SET_NULL)
    @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    @Size(max = 255)
    @NotNull
    @Column(name = "name", nullable = false)
    private String name;

    @NotNull
    @Column(name = "description", nullable = false, length = Integer.MAX_VALUE)
    private String description;

    /** TO_DO / IN_PROGRESS / DONE, zapisywany jako tekst. */
    @NotNull
    @Enumerated(EnumType.STRING)
    @ColumnDefault("'TO_DO'")
    @Column(name = "status", nullable = false, length = 20)
    private TaskStatus status = TaskStatus.TO_DO;

    /** Ustawione dokładnie wtedy, gdy zadanie ma status DONE (CHECK w bazie). */
    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "deadline")
    private Instant deadline;

    @NotNull
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /**
     * Zmienia status razem z {@code completedAt}: ustawiane przy przejściu do DONE, czyszczone przy wyjściu z DONE.
     * Ponowne ustawienie tego samego statusu niczego nie zmienia (zachowuje pierwotny {@code completedAt}).
     * Tu nie ma ograniczeń kierunku - pilnuje ich serwis (pracownik nie cofa statusu).
     */
    public void changeStatus(TaskStatus status, Instant now) {
        Objects.requireNonNull(status, "status");
        if (status == this.status) {
            return;
        }
        this.status = status;
        this.completedAt = status == TaskStatus.DONE ? now : null;
    }
}
