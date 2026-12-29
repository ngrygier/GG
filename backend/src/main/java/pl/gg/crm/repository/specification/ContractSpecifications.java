package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.enums.ContractStatus;

import java.time.LocalDate;
import java.util.List;

import static pl.gg.crm.repository.specification.LikePatterns.containsIgnoreCase;

/**
 * Warunki filtrowania i wyszukiwania umów (WF30). Łączy je AND {@code ContractService.filterContracts};
 * puste kryteria nie dodają warunku.
 */
public final class ContractSpecifications {

    private ContractSpecifications() {
    }

    /** Umowy jednego klienta (porównanie klucza obcego, bez JOIN). */
    public static Specification<Contract> hasClient(Integer clientId) {
        return (root, query, cb) -> cb.equal(root.get("client").get("id"), clientId);
    }

    /** Umowy w danym statusie. */
    public static Specification<Contract> hasStatus(ContractStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    /** Umowa utworzona z oferty. */
    public static Specification<Contract> hasOffer(Integer offerId) {
        return (root, query, cb) -> cb.equal(root.get("offer").get("id"), offerId);
    }

    /** Umowa powiązana z projektem. */
    public static Specification<Contract> hasProject(Integer projectId) {
        return (root, query, cb) -> cb.equal(root.get("project").get("id"), projectId);
    }

    /** Data podpisania tego dnia lub później. Niepodpisane umowy nie pasują. */
    public static Specification<Contract> signedDateFrom(LocalDate date) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("signedDate"), date);
    }

    /** Data podpisania tego dnia lub wcześniej. Niepodpisane umowy nie pasują. */
    public static Specification<Contract> signedDateTo(LocalDate date) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("signedDate"), date);
    }

    /**
     * Wyszukiwanie tekstowe jak w ofertach ({@link OfferSpecifications#matchesQuery}): każde słowo musi pasować
     * do numeru umowy albo nazwy klienta (OR między polami, AND między słowami).
     */
    public static Specification<Contract> matchesQuery(String q) {
        List<String> tokens = OfferSpecifications.tokenize(q);
        return (root, query, cb) -> {
            // jeden JOIN dla wszystkich słów; klient jest obowiązkowy (ManyToOne), więc umowy się nie dublują
            Join<Contract, Client> client = root.join("client");
            return cb.and(tokens.stream()
                    .map(token -> cb.or(
                            containsIgnoreCase(cb, root.get("contractNumber"), token),
                            containsIgnoreCase(cb, client.get("firstName"), token),
                            containsIgnoreCase(cb, client.get("lastName"), token),
                            containsIgnoreCase(cb, client.get("companyName"), token)))
                    .toArray(Predicate[]::new));
        };
    }
}
