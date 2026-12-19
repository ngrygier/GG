package pl.gg.crm.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Formula;

@Getter
@Setter
@Entity
@Table(name = "designers")
public class Designer {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "designers_id_gen")
    @SequenceGenerator(name = "designers_id_gen", sequenceName = "designers_designer_id_seq", allocationSize = 1)
    @Column(name = "designer_id", nullable = false)
    private Integer id;

    @Size(max = 50)
    @Column(name = "first_name", length = 50)
    private String firstName;

    @Size(max = 50)
    @Column(name = "last_name", length = 50)
    private String lastName;

    @Size(max = 150)
    @Column(name = "company_name", length = 150)
    private String companyName;

    @Size(max = 20)
    @NotNull
    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;

    @Size(max = 100)
    @NotNull
    @Column(name = "email", nullable = false, length = 100)
    private String email;

    @Size(max = 2000)
    @Column(name = "note", length = Integer.MAX_VALUE)
    private String note;

    /**
     * Klucz sortowania alfabetycznego: nazwa firmy albo "nazwisko imię", małymi literami - firmy i osoby tworzą jedną
     * listę A-Z. Wyliczany w zapytaniu, bez kolumny w bazie.
     */
    @Setter(AccessLevel.NONE)
    @Formula("lower(coalesce(nullif(trim(company_name), ''), "
            + "trim(coalesce(last_name, '') || ' ' || coalesce(first_name, ''))))")
    private String sortName;

}