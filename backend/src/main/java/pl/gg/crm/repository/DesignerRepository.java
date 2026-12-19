package pl.gg.crm.repository;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pl.gg.crm.entity.Designer;

import java.util.List;

@Repository
public interface DesignerRepository extends JpaRepository<Designer, Integer> {

    // --- Searching (partial, case-insensitive) ---

    List<Designer> findByFirstNameContainingIgnoreCase(String firstName, Sort sort);

    List<Designer> findByLastNameContainingIgnoreCase(String lastName, Sort sort);

    List<Designer> findByFirstNameContainingIgnoreCaseAndLastNameContainingIgnoreCase(
            String firstName, String lastName, Sort sort);

    List<Designer> findByEmailContainingIgnoreCase(String email, Sort sort);

    List<Designer> findByPhoneNumberContaining(String phoneNumber, Sort sort);

    /**
     * Free-text search: matches the phrase against first name, last name, company name, email or phone number.
     */
    @Query("""
            SELECT d FROM Designer d
            WHERE LOWER(d.firstName) LIKE LOWER(CONCAT('%', :phrase, '%'))
               OR LOWER(d.lastName) LIKE LOWER(CONCAT('%', :phrase, '%'))
               OR LOWER(d.companyName) LIKE LOWER(CONCAT('%', :phrase, '%'))
               OR LOWER(d.email) LIKE LOWER(CONCAT('%', :phrase, '%'))
               OR d.phoneNumber LIKE CONCAT('%', :phrase, '%')
            """)
    List<Designer> search(@Param("phrase") String phrase, Sort sort);

    // --- Filtering ---

    /**
     * Combined filter: every parameter is optional (null = ignored); given parameters are AND-ed
     * and matched partially, case-insensitively.
     */
    @Query("""
            SELECT d FROM Designer d
            WHERE (:firstName IS NULL OR LOWER(d.firstName) LIKE LOWER(CONCAT('%', :firstName, '%')))
              AND (:lastName IS NULL OR LOWER(d.lastName) LIKE LOWER(CONCAT('%', :lastName, '%')))
              AND (:companyName IS NULL OR LOWER(d.companyName) LIKE LOWER(CONCAT('%', :companyName, '%')))
              AND (:email IS NULL OR LOWER(d.email) LIKE LOWER(CONCAT('%', :email, '%')))
              AND (:phoneNumber IS NULL OR d.phoneNumber LIKE CONCAT('%', :phoneNumber, '%'))
            """)
    List<Designer> filter(@Param("firstName") String firstName,
                          @Param("lastName") String lastName,
                          @Param("companyName") String companyName,
                          @Param("email") String email,
                          @Param("phoneNumber") String phoneNumber,
                          Sort sort);

    /**
     * Designers who have at least one commission for the given client.
     */
    @Query("""
            SELECT d FROM Designer d
            WHERE d.id IN (SELECT dc.designer.id FROM DesignerCommission dc WHERE dc.client.id = :clientId)
            """)
    List<Designer> findByCommissionClientId(@Param("clientId") Integer clientId, Sort sort);

    /**
     * Designers who have at least one commission with the given status.
     */
    @Query("""
            SELECT d FROM Designer d
            WHERE d.id IN (SELECT dc.designer.id FROM DesignerCommission dc WHERE LOWER(dc.status) = LOWER(:status))
            """)
    List<Designer> findByCommissionStatus(@Param("status") String status, Sort sort);

    /** Czy projektant ma prowizje - takiego projektanta nie usuwamy (klucz obcy w {@code designer_commissions}). */
    @Query("""
            SELECT CASE WHEN COUNT(dc) > 0 THEN true ELSE false END FROM DesignerCommission dc
            WHERE dc.designer.id = :designerId
            """)
    boolean hasCommissions(@Param("designerId") Integer designerId);
}
