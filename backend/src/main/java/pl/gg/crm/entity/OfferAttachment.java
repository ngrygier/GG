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

/** Załącznik do oferty albo umowy (PDF albo zdjęcie) razem z treścią pliku. */
@Getter
@Setter
@Entity
@Table(name = "offer_attachments")
public class OfferAttachment {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "offer_attachments_id_gen")
    @SequenceGenerator(name = "offer_attachments_id_gen", sequenceName = "offer_attachments_attachment_id_seq", allocationSize = 1)
    @Column(name = "attachment_id", nullable = false)
    private Integer id;

    /** Ustawiona jest oferta albo umowa, nigdy obie (CHECK w bazie). */
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "offer_id")
    private Offer offer;

    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "contract_id")
    private Contract contract;

    @Size(max = 255)
    @NotNull
    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Size(max = 50)
    @NotNull
    @Column(name = "content_type", nullable = false, length = 50)
    private String contentType;

    /** Rozmiar w bajtach. */
    @NotNull
    @Column(name = "file_size", nullable = false)
    private Integer fileSize;

    @NotNull
    @Column(name = "content", nullable = false)
    private byte[] content;

    @NotNull
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
