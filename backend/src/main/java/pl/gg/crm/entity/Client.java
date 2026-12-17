package pl.gg.crm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Getter
@Setter
@Entity
@Table(name = "clients")
public class Client {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "clients_id_gen")
    @SequenceGenerator(name = "clients_id_gen", sequenceName = "clients_client_id_seq", allocationSize = 1)
    @Column(name = "client_id", nullable = false)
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

    @Size(max = 100)
    @NotNull
    @Column(name = "email", nullable = false, length = 100)
    private String email;

    @Size(max = 20)
    @NotNull
    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;

    /**
     * Ustawiane przez serwis przy tworzeniu. {@code @ColumnDefault} dotyczy tylko DDL - Hibernate i tak wstawia
     * wartość pola, więc bez ustawienia INSERT naruszyłby NOT NULL.
     */
    @NotNull
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Czy firma aktualnie realizuje dla klienta zlecenie. Informacja dla pracowników - nie ogranicza żadnych operacji.
     * Konwencja jak {@code User.isActive}; DEFAULT w kolumnie uzupełnia istniejące wiersze przy dodaniu kolumny.
     */
    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    /**
     * Od kiedy klient jest aktywny: moment przypisania mu pierwszego projektu; {@code null} = klient bez projektów.
     * Zapisywana wyłącznie zapytaniami {@code ClientRepository} wywoływanymi przez {@code ClientActivityService}
     * (dlatego insertable/updatable = false - Hibernate nie nadpisze jej nieaktualną wartością z pamięci).
     */
    @Setter(AccessLevel.NONE)
    @Column(name = "active_since", insertable = false, updatable = false)
    private Instant activeSince;

    /**
     * Klucz sortowania alfabetycznego ({@code sort=sortName}): nazwa firmy, a dla osoby prywatnej "nazwisko imię",
     * małymi literami. Kolumna generowana w bazie (migracja V11) - tylko do odczytu, nie trafia do API.
     */
    @Setter(AccessLevel.NONE)
    @Getter(AccessLevel.NONE)
    @Column(name = "sort_name", length = 150, insertable = false, updatable = false)
    private String sortName;

    /**
     * Projektant, który polecił klienta firmie (opcjonalny). Po usunięciu projektanta pole jest zerowane (migracja V8).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.SET_NULL)
    @JoinColumn(name = "designer_id")
    private Designer designer;

    /**
     * Strona odwrotna relacji {@link ClientAddress#getClient()} - bez zmian w schemacie (kolumna {@code client_id}
     * jest po stronie adresu). Adresy zmieniamy wyłącznie przez {@link #addAddress} / {@link #removeAddress},
     * dzięki czemu obie strony relacji są spójne, a usunięty z listy adres jest kasowany (orphanRemoval).
     */
    @Setter(AccessLevel.NONE)
    @Getter(AccessLevel.NONE)
    @OneToMany(mappedBy = "client", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<ClientAddress> addresses = new ArrayList<>();

    public List<ClientAddress> getAddresses() {
        return Collections.unmodifiableList(addresses);
    }

    public void addAddress(ClientAddress address) {
        addresses.add(address);
        address.setClient(this);
    }

    public void removeAddress(ClientAddress address) {
        addresses.remove(address);
    }

}