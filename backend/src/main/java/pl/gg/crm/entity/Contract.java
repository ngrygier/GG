package pl.gg.crm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import pl.gg.crm.enums.ContractStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@Entity
@Table(name = "contracts", uniqueConstraints = {
        @UniqueConstraint(name = "contracts_project_id_key", columnNames = {"project_id"}),
        @UniqueConstraint(name = "contracts_offer_id_key", columnNames = {"offer_id"}),
        @UniqueConstraint(name = "contracts_contract_number_key", columnNames = {"contract_number"})
})
public class Contract {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "contracts_id_gen")
    @SequenceGenerator(name = "contracts_id_gen", sequenceName = "contracts_contract_id_seq", allocationSize = 1)
    @Column(name = "contract_id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;

    /** Oferta, z której powstała umowa. NULL, gdy umowa powstała niezależnie od oferty. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offer_id")
    private Offer offer;

    /** NULL, dopóki umowa nie ma projektu. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Size(max = 50)
    @NotNull
    @Column(name = "contract_number", nullable = false, length = 50)
    private String contractNumber;

    /** Wymagana dla statusu SIGNED (CHECK w bazie). */
    @Column(name = "signed_date")
    private LocalDate signedDate;

    @NotNull
    @Column(name = "contract_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal contractValue;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private ContractStatus status;

    @Size(max = 255)
    @Column(name = "document_path")
    private String documentPath;

}