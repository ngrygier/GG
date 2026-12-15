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
@Table(name = "announcements")
public class Announcement {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "announcements_id_gen")
    @SequenceGenerator(name = "announcements_id_gen", sequenceName = "announcements_announcement_id_seq", allocationSize = 1)
    @Column(name = "announcement_id", nullable = false)
    private Integer id;

    @Size(max = 200)
    @NotNull
    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @NotNull
    @Column(name = "content", nullable = false, length = Integer.MAX_VALUE)
    private String content;

    /** Ustawiane przy tworzeniu, nie zmienia się przy edycji. */
    @NotNull
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "published_at", nullable = false)
    private Instant publishedAt;

    /** Opcjonalna; po tej chwili ogłoszenie widzi tylko właściciel. */
    @Column(name = "expires_at")
    private Instant expiresAt;

    /** Autor ustalany z zalogowanego użytkownika. NULL po usunięciu pracownika (SET NULL). */
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.SET_NULL)
    @JoinColumn(name = "author_id")
    private Employee author;

    public boolean isExpiredAt(Instant now) {
        return expiresAt != null && !expiresAt.isAfter(now);
    }
}
