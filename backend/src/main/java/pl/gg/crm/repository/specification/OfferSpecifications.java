package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Offer;
import pl.gg.crm.enums.OfferStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

import static pl.gg.crm.repository.specification.LikePatterns.containsIgnoreCase;

/**
 * Warunki filtrowania i wyszukiwania ofert (WF24). Łączy je AND {@code OfferService.filterOffers};
 * puste kryteria nie dodają warunku.
 */
public final class OfferSpecifications {

    static final int MAX_QUERY_TOKENS = 5;

    private OfferSpecifications() {
    }

    /** Oferty jednego klienta (porównanie klucza obcego, bez JOIN). */
    public static Specification<Offer> hasClient(Integer clientId) {
        return (root, query, cb) -> cb.equal(root.get("client").get("id"), clientId);
    }

    /** Oferty utworzone przez pracownika. */
    public static Specification<Offer> createdBy(Integer employeeId) {
        return (root, query, cb) -> cb.equal(root.get("createdBy").get("id"), employeeId);
    }

    /** W bazie status jest tekstem, np. {@code "SENT"}. */
    public static Specification<Offer> hasStatus(OfferStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status.name());
    }

    /** Data oferty tego dnia lub później. */
    public static Specification<Offer> offerDateFrom(LocalDate date) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("offerDate"), date);
    }

    /** Data oferty tego dnia lub wcześniej. */
    public static Specification<Offer> offerDateTo(LocalDate date) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("offerDate"), date);
    }

    /** Kwota co najmniej taka. */
    public static Specification<Offer> amountFrom(BigDecimal amount) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("totalAmount"), amount);
    }

    /** Kwota co najwyżej taka. */
    public static Specification<Offer> amountTo(BigDecimal amount) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("totalAmount"), amount);
    }

    /**
     * Wyszukiwanie tekstowe: zapytanie dzielone na słowa (max {@value #MAX_QUERY_TOKENS}); każde słowo musi pasować
     * do numeru lub opisu oferty albo nazwy klienta (OR między polami, AND między słowami).
     */
    public static Specification<Offer> matchesQuery(String q) {
        List<String> tokens = tokenize(q);
        return (root, query, cb) -> {
            // jeden JOIN dla wszystkich słów; klient jest obowiązkowy (ManyToOne), więc oferty się nie dublują
            Join<Offer, Client> client = root.join("client");
            return cb.and(tokens.stream()
                    .map(token -> cb.or(
                            containsIgnoreCase(cb, root.get("offerNumber"), token),
                            containsIgnoreCase(cb, root.get("description"), token),
                            containsIgnoreCase(cb, client.get("firstName"), token),
                            containsIgnoreCase(cb, client.get("lastName"), token),
                            containsIgnoreCase(cb, client.get("companyName"), token)))
                    .toArray(Predicate[]::new));
        };
    }

    static List<String> tokenize(String q) {
        return Arrays.stream(q.trim().split("\\s+"))
                .filter(token -> !token.isEmpty())
                .map(token -> token.toLowerCase(Locale.ROOT))
                .distinct()
                .limit(MAX_QUERY_TOKENS)
                .toList();
    }
}
