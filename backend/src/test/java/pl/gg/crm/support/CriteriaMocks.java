package pl.gg.crm.support;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;

import java.util.HashMap;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;

/**
 * Atrapy Criteria API do sprawdzania, jakie warunki buduje {@link Specification} - bez bazy danych
 * (projekt nie ma Testcontainers). Każda ścieżka {@code root.get("pole")} i {@code root.get("a").get("b")}
 * zwraca stały mock, a {@code cb.lower(ścieżka)} - stałe wyrażenie, więc można je weryfikować w {@code cb}.
 */
@SuppressWarnings({"unchecked", "rawtypes"})
public final class CriteriaMocks<T> {

    public final Root<T> root = mock(Root.class);
    public final CriteriaQuery<?> query = mock(CriteriaQuery.class);
    public final CriteriaBuilder cb = mock(CriteriaBuilder.class);

    private final Map<String, Path> paths = new HashMap<>();
    private final Map<Path, Expression> lowered = new HashMap<>();

    public CriteriaMocks() {
        lenient().when(root.get(anyString())).thenAnswer(invocation -> path(invocation.getArgument(0)));
        lenient().when(cb.lower(any())).thenAnswer(invocation ->
                lowered.computeIfAbsent(invocation.getArgument(0), key -> mock(Expression.class)));
    }

    /**
     * Ścieżka, np. {@code "name"} albo {@code "assignedTo.id"}. Ścieżkę, której specyfikacja nie użyła, pobierz
     * do zmiennej przed {@code verify(...)} - tworzenie mocka wewnątrz weryfikacji psuje ją w Mockito.
     */
    public Path path(String name) {
        return paths.computeIfAbsent(name, key -> {
            Path path = mock(Path.class);
            lenient().when(path.get(anyString())).thenAnswer(invocation -> path(key + "." + invocation.getArgument(0)));
            return path;
        });
    }

    /** {@code lower(ścieżka)}, np. do weryfikacji {@code cb.like(lower("name"), ...)}. */
    public Expression<String> lower(String name) {
        return lowered.computeIfAbsent(path(name), key -> mock(Expression.class));
    }

    public void apply(Specification<T> specification) {
        specification.toPredicate(root, query, cb);
    }
}
