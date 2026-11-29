package pl.gg.crm.repository.specification;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;
import pl.gg.crm.dto.client.ClientFilter;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.ClientAddress;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.validation.PhoneNumbers;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Filtrowanie i wyszukiwanie klientów przez Spring Data JPA Specifications.
 *
 * <ul>
 *     <li>Kryteria łączone są AND ({@link Specification#allOf}).</li>
 *     <li>Kryteria adresowe to {@code EXISTS} na {@code client_addresses}, a nie JOIN - klient z kilkoma adresami
 *         nie dubluje się w wynikach, więc paginacja i {@code count} są poprawne.</li>
 *     <li>Dopasowanie częściowe: {@code lower(pole) like %wartość%} z escapowaniem {@code % _ \}.</li>
 * </ul>
 */
public final class ClientSpecifications {

    /** Strefa, w której interpretujemy daty {@code createdFrom} / {@code createdTo}. */
    static final ZoneId ZONE = ZoneId.of("Europe/Warsaw");
    static final int MAX_QUERY_TOKENS = 5;
    static final int MIN_PHONE_DIGITS = 3;
    private static final Pattern PHONE_LIKE = Pattern.compile("^\\+?[0-9()\\-]+$");
    private static final char ESCAPE = '\\';

    private ClientSpecifications() {
    }

    public static Specification<Client> fromFilter(ClientFilter filter) {
        List<Specification<Client>> specs = new ArrayList<>();
        if (hasText(filter.name())) {
            specs.add(nameContains(filter.name()));
        }
        if (filter.type() != null) {
            specs.add(hasType(filter.type()));
        }
        if (filter.active() != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("isActive"), filter.active()));
        }
        if (hasText(filter.email())) {
            specs.add((root, query, cb) -> contains(cb, root.get("email"), filter.email()));
        }
        if (hasText(filter.phone())) {
            specs.add(phoneContains(filter.phone()));
        }
        if (hasText(filter.city()) || hasText(filter.street()) || hasText(filter.postalCode())) {
            specs.add(hasAddress((cb, address) -> {
                List<Predicate> predicates = new ArrayList<>();
                if (hasText(filter.city())) {
                    predicates.add(contains(cb, address.get("city"), filter.city()));
                }
                if (hasText(filter.street())) {
                    predicates.add(contains(cb, address.get("street"), filter.street()));
                }
                if (hasText(filter.postalCode())) {
                    predicates.add(startsWith(cb, address.get("postalCode"), filter.postalCode()));
                }
                return cb.and(predicates.toArray(Predicate[]::new));
            }));
        }
        if (filter.createdFrom() != null) {
            specs.add((root, query, cb) ->
                    cb.greaterThanOrEqualTo(root.get("createdAt"), startOfDay(filter.createdFrom())));
        }
        if (filter.createdTo() != null) {
            specs.add((root, query, cb) ->
                    cb.lessThan(root.get("createdAt"), startOfDay(filter.createdTo().plusDays(1))));
        }
        if (hasText(filter.q())) {
            specs.add(matchesQuery(filter.q()));
        }
        return Specification.allOf(specs);
    }

    /** Nazwa = nazwa firmy, imię, nazwisko albo "imię nazwisko". */
    static Specification<Client> nameContains(String value) {
        return (root, query, cb) -> {
            Expression<String> fullName = cb.concat(cb.concat(root.get("firstName"), " "), root.get("lastName"));
            return cb.or(
                    contains(cb, root.get("companyName"), value),
                    contains(cb, root.get("firstName"), value),
                    contains(cb, root.get("lastName"), value),
                    contains(cb, fullName, value));
        };
    }

    /**
     * Typ jest wyliczany: firma = niepusta nazwa firmy, tak jak {@link ClientType#fromCompanyName}.
     * API zapisuje pustą nazwę jako NULL, ale pusty string może trafić do bazy spoza API (np. migracja).
     */
    static Specification<Client> hasType(ClientType type) {
        return (root, query, cb) -> {
            Expression<String> companyName = root.get("companyName");
            Predicate hasCompany = cb.and(cb.isNotNull(companyName), cb.notEqual(cb.trim(companyName), ""));
            return type == ClientType.COMPANY ? hasCompany : cb.not(hasCompany);
        };
    }

    /** Telefony są zapisane znormalizowane (+ i cyfry), więc porównujemy same cyfry. */
    static Specification<Client> phoneContains(String value) {
        String digits = PhoneNumbers.digitsOnly(value);
        return (root, query, cb) -> digits.isEmpty()
                ? cb.disjunction()
                : cb.like(root.get("phoneNumber"), "%" + escapeLike(digits) + "%", ESCAPE);
    }

    /**
     * Wyszukiwanie tekstowe: zapytanie dzielone na słowa (max {@value #MAX_QUERY_TOKENS}); każde słowo musi pasować
     * do któregoś pola klienta lub jego adresu (OR między polami, AND między słowami).
     */
    static Specification<Client> matchesQuery(String q) {
        List<Specification<Client>> perToken = tokenize(q).stream()
                .map(ClientSpecifications::matchesToken)
                .toList();
        return Specification.allOf(perToken);
    }

    private static Specification<Client> matchesToken(String token) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>(List.of(
                    contains(cb, root.get("firstName"), token),
                    contains(cb, root.get("lastName"), token),
                    contains(cb, root.get("companyName"), token),
                    contains(cb, root.get("email"), token)));
            if (looksLikePhoneNumber(token)) {
                String digits = PhoneNumbers.digitsOnly(token);
                predicates.add(cb.like(root.get("phoneNumber"), "%" + escapeLike(digits) + "%", ESCAPE));
            }
            predicates.add(addressExists(root, query, cb, (builder, address) -> builder.or(
                    contains(builder, address.get("street"), token),
                    contains(builder, address.get("city"), token),
                    contains(builder, address.get("postalCode"), token))));
            return cb.or(predicates.toArray(Predicate[]::new));
        };
    }

    private static Specification<Client> hasAddress(AddressCondition condition) {
        return (root, query, cb) -> addressExists(root, query, cb, condition);
    }

    private static Predicate addressExists(Root<Client> root, CriteriaQuery<?> query, CriteriaBuilder cb,
                                           AddressCondition condition) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<ClientAddress> address = subquery.from(ClientAddress.class);
        subquery.select(address.get("id"))
                .where(cb.equal(address.get("client"), root), condition.apply(cb, address));
        return cb.exists(subquery);
    }

    /**
     * Słowo porównujemy z telefonem tylko, gdy wygląda jak (fragment) numeru: same cyfry i separatory, min.
     * {@value #MIN_PHONE_DIGITS} cyfry. Inaczej np. "B2B" zamieniłoby się w "2" i pasowało do prawie każdego numeru.
     */
    static boolean looksLikePhoneNumber(String token) {
        return PHONE_LIKE.matcher(token).matches() && PhoneNumbers.digitsOnly(token).length() >= MIN_PHONE_DIGITS;
    }

    static List<String> tokenize(String q) {
        return Arrays.stream(q.trim().split("\\s+"))
                .filter(token -> !token.isEmpty())
                .map(token -> token.toLowerCase(Locale.ROOT))
                .distinct()
                .limit(MAX_QUERY_TOKENS)
                .toList();
    }

    static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static Predicate contains(CriteriaBuilder cb, Expression<String> field, String value) {
        return cb.like(cb.lower(field), "%" + escapeLike(normalize(value)) + "%", ESCAPE);
    }

    private static Predicate startsWith(CriteriaBuilder cb, Expression<String> field, String value) {
        return cb.like(cb.lower(field), escapeLike(normalize(value)) + "%", ESCAPE);
    }

    private static String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private static Instant startOfDay(LocalDate date) {
        return date.atStartOfDay(ZONE).toInstant();
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    @FunctionalInterface
    private interface AddressCondition {
        Predicate apply(CriteriaBuilder cb, Root<ClientAddress> address);
    }
}
