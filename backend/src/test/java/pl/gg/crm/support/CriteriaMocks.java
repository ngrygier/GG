package pl.gg.crm.support;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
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
 *
 * <p>Podzapytanie skorelowane: {@code query.subquery(...)} zwraca {@link #subquery}, a jego {@code correlate(root)} -
 * osobny {@link #correlatedRoot}. Jego {@code join("x")} daje złączenie, którego {@code get("y")} to ścieżka
 * {@code "x.y"}, więc warunek w {@code EXISTS} weryfikuje się tak samo jak zwykły, np.
 * {@code cb.equal(path("assignees.id"), 5)}, a samo {@code EXISTS} - przez {@code cb.exists(subquery)}.
 * {@code cb.exists(...)} zwraca stały {@link #exists}, więc {@code NOT EXISTS} weryfikuje się przez
 * {@code cb.not(exists)}.
 * Złączenia na głównym {@link #root} nie są obsłużone - specyfikacje list nie powinny ich robić.
 */
@SuppressWarnings({"unchecked", "rawtypes"})
public final class CriteriaMocks<T> {

    public final Root<T> root = mock(Root.class);
    public final CriteriaQuery<?> query = mock(CriteriaQuery.class);
    public final CriteriaBuilder cb = mock(CriteriaBuilder.class);
    public final Subquery subquery = mock(Subquery.class);
    public final Root<T> correlatedRoot = mock(Root.class);
    public final Predicate exists = mock(Predicate.class);

    private final Map<String, Path> paths = new HashMap<>();
    private final Map<Path, Expression> lowered = new HashMap<>();
    private final Map<String, Join> joins = new HashMap<>();

    public CriteriaMocks() {
        lenient().when(root.get(anyString())).thenAnswer(invocation -> path(invocation.getArgument(0)));
        lenient().when(query.subquery(any(Class.class))).thenReturn(subquery);
        lenient().when(subquery.correlate(root)).thenReturn(correlatedRoot);
        lenient().when(correlatedRoot.join(anyString())).thenAnswer(invocation -> join(invocation.getArgument(0)));
        lenient().when(subquery.select(any())).thenReturn(subquery);
        lenient().when(cb.exists(any())).thenReturn(exists);
        lenient().when(cb.lower(any())).thenAnswer(invocation ->
                lowered.computeIfAbsent(invocation.getArgument(0), key -> mock(Expression.class)));
    }

    /**
     * Ścieżka, np. {@code "name"} albo {@code "project.id"}. Ścieżkę, której specyfikacja nie użyła, pobierz
     * do zmiennej przed {@code verify(...)} - tworzenie mocka wewnątrz weryfikacji psuje ją w Mockito.
     */
    public Path path(String name) {
        return paths.computeIfAbsent(name, key -> {
            Path path = mock(Path.class);
            lenient().when(path.get(anyString())).thenAnswer(invocation -> path(key + "." + invocation.getArgument(0)));
            return path;
        });
    }

    /** Złączenie {@code correlatedRoot.join(name)} w podzapytaniu; jego {@code get("pole")} to ścieżka {@code "name.pole"}. */
    public Join join(String name) {
        return joins.computeIfAbsent(name, key -> {
            Join join = mock(Join.class);
            lenient().when(join.get(anyString())).thenAnswer(invocation -> path(key + "." + invocation.getArgument(0)));
            return join;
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
