package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Project;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

import static pl.gg.crm.repository.specification.LikePatterns.containsIgnoreCase;

/**
 * Warunki filtrowania i wyszukiwania projektów (WF15). Łączy je AND {@code ProjectService.filterProjects};
 * puste kryteria nie dodają warunku.
 */
public final class ProjectSpecifications {

    static final int MAX_QUERY_TOKENS = 5;

    private ProjectSpecifications() {
    }

    /** Projekty jednego klienta (porównanie klucza obcego, bez JOIN). */
    public static Specification<Project> hasClient(Integer clientId) {
        return (root, query, cb) -> cb.equal(root.get("client").get("id"), clientId);
    }

    /** Status bez rozróżniania wielkości liter - w bazie jest zwykłym tekstem. */
    public static Specification<Project> hasStatus(String status) {
        return (root, query, cb) -> cb.equal(cb.lower(root.get("status")), status.trim().toLowerCase(Locale.ROOT));
    }

    /** Fragment miasta montażu. */
    public static Specification<Project> cityContains(String city) {
        return (root, query, cb) -> containsIgnoreCase(cb, root.get("installationCity"), city);
    }

    /** Termin realizacji tego dnia lub później. Projekty bez terminu nie pasują. */
    public static Specification<Project> endDateFrom(LocalDate date) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("endDate"), date);
    }

    /** Termin realizacji tego dnia lub wcześniej. Projekty bez terminu nie pasują. */
    public static Specification<Project> endDateTo(LocalDate date) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("endDate"), date);
    }

    /**
     * Wyszukiwanie tekstowe: zapytanie dzielone na słowa (max {@value #MAX_QUERY_TOKENS}); każde słowo musi pasować
     * do nazwy lub opisu projektu, adresu montażu albo nazwy klienta (OR między polami, AND między słowami).
     */
    public static Specification<Project> matchesQuery(String q) {
        List<String> tokens = tokenize(q);
        return (root, query, cb) -> {
            // jeden JOIN dla wszystkich słów; klient jest obowiązkowy (ManyToOne), więc projekty się nie dublują
            Join<Project, Client> client = root.join("client");
            return cb.and(tokens.stream()
                    .map(token -> cb.or(
                            containsIgnoreCase(cb, root.get("projectName"), token),
                            containsIgnoreCase(cb, root.get("description"), token),
                            containsIgnoreCase(cb, root.get("installationStreet"), token),
                            containsIgnoreCase(cb, root.get("installationCity"), token),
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
