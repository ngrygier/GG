package pl.gg.crm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.ColumnDefault;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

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
     * Przypisani pracownicy (tabela {@code task_assignees}, migracja V14). API wymaga co najmniej jednego przy
     * tworzeniu i edycji, ale zbiór może zostać pusty, gdy wszystkich przypisanych usunięto (ON DELETE CASCADE).
     * Listy zadań doładowują przypisanych paczkami ({@code @BatchSize}) zamiast fetch joina, żeby paginacja
     * zostawała w bazie.
     */
    @ManyToMany
    @JoinTable(name = "task_assignees",
            joinColumns = @JoinColumn(name = "task_id"),
            inverseJoinColumns = @JoinColumn(name = "employee_id"))
    @BatchSize(size = 50)
    private Set<Employee> assignees = new HashSet<>();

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

    /** Zastępuje cały zbiór przypisanych (edycja nie dopisuje do dotychczasowych, tylko ustawia nowy stan). */
    public void replaceAssignees(Collection<Employee> employees) {
        Objects.requireNonNull(employees, "employees");
        assignees.clear();
        assignees.addAll(employees);
    }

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
