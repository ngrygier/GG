package pl.gg.crm.common.pagination;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import pl.gg.crm.exception.InvalidRequestException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Tworzy {@link Pageable} z parametrów listy: {@code page}, {@code size} i {@code sort}.
 * Złe wartości kończą się błędem 400 ({@link InvalidRequestException}).
 *
 * <p>{@code sort} podajemy jako {@code pole} albo {@code pole,asc|desc}. Bez niego zostaje
 * domyślne sortowanie modułu. Przykład w kontrolerze:
 *
 * <pre>{@code
 * @GetMapping
 * public PageResponse<EmployeeResponseDTO> getEmployees(
 *         @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
 *         @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
 *         @RequestParam(required = false) String sort) {
 *     Pageable pageable = PageRequests.of(page, size, sort, DEFAULT_SORT, Set.of("lastName", "firstName", "id"));
 *     ...
 * }
 * }</pre>
 */
public final class PageRequests {

    public static final String DEFAULT_PAGE = "0";
    public static final String DEFAULT_SIZE = "10";
    public static final int MAX_SIZE = 100;

    private static final String ID = "id";

    private PageRequests() {
    }

    public static Pageable of(int page, int size, String sort, Sort defaultSort, Set<String> sortableFields) {
        return of(page, size, sort, defaultSort, sortableFields, Sort.unsorted());
    }

    /** {@code nameSort} - patrz {@link #parseSort}. */
    public static Pageable of(
            int page, int size, String sort, Sort defaultSort, Set<String> sortableFields, Sort nameSort) {
        if (page < 0) {
            throw new InvalidRequestException("Page must not be negative");
        }
        if (size < 1 || size > MAX_SIZE) {
            throw new InvalidRequestException("Size must be between 1 and " + MAX_SIZE);
        }
        return PageRequest.of(page, size, parseSort(sort, defaultSort, sortableFields, nameSort));
    }

    /**
     * Samo sortowanie, dla list bez paginacji.
     *
     * @param nameSort pełne sortowanie alfabetyczne, np. {@code lastName, firstName, id}: wybór jego pierwszego
     *                 pola ({@code sort=lastName,desc}) sortuje też po dalszych, w tym samym kierunku
     */
    public static Sort parseSort(String sort, Sort defaultSort, Set<String> sortableFields, Sort nameSort) {
        if (sort == null || sort.isBlank()) {
            return defaultSort;
        }

        String[] parts = sort.split(",", -1);
        if (parts.length > 2) {
            throw new InvalidRequestException("Sort must have the form field or field,asc|desc");
        }

        String field = parts[0].trim();
        if (!sortableFields.contains(field)) {
            throw new InvalidRequestException("Cannot sort by: " + field);
        }

        Sort.Direction direction = parts.length == 2 ? parseDirection(parts[1]) : Sort.Direction.ASC;
        Sort result = Sort.by(direction, field);
        if (ID.equals(field)) {
            return result;
        }

        List<String> nameFields = nameSort.stream().map(Sort.Order::getProperty).toList();
        if (!nameFields.isEmpty() && nameFields.getFirst().equals(field)) {
            for (String next : nameFields.subList(1, nameFields.size())) {
                if (!ID.equals(next)) {
                    result = result.and(Sort.by(direction, next));
                }
            }
        }

        // dodatkowo po id, żeby przy takich samych wartościach kolejność nie zmieniała się między stronami
        return result.and(Sort.by(ID));
    }

    private static Sort.Direction parseDirection(String value) {
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "asc" -> Sort.Direction.ASC;
            case "desc" -> Sort.Direction.DESC;
            default -> throw new InvalidRequestException("Sort direction must be asc or desc");
        };
    }
}
