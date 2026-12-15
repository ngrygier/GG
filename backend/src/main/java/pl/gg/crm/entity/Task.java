package pl.gg.crm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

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

    /** {@code false} = TODO, {@code true} = DONE. */
    @NotNull
    @ColumnDefault("false")
    @Column(name = "completed", nullable = false)
    private Boolean completed = false;

    /** Ustawione dokładnie wtedy, gdy zadanie jest zakończone (CHECK w bazie). */
    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "deadline")
    private Instant deadline;

    @NotNull
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Zmienia status razem z {@code completedAt}; ponowne ustawienie tego samego statusu niczego nie zmienia. */
    public void changeStatus(boolean completed, Instant now) {
        if (Boolean.valueOf(completed).equals(this.completed)) {
            return;
        }
        this.completed = completed;
        this.completedAt = completed ? now : null;
    }
}
