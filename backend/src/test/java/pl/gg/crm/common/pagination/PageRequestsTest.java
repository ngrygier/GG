package pl.gg.crm.common.pagination;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import pl.gg.crm.exception.InvalidRequestException;

import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PageRequestsTest {

    private static final Sort DEFAULT_SORT = Sort.by("lastName", "id");
    private static final Set<String> SORTABLE = Set.of("lastName", "id");

    @Test
    void usesPageSizeAndDefaultSort() {
        Pageable pageable = PageRequests.of(2, 20, null, DEFAULT_SORT, SORTABLE);

        assertThat(pageable.getPageNumber()).isEqualTo(2);
        assertThat(pageable.getPageSize()).isEqualTo(20);
        assertThat(pageable.getSort()).isEqualTo(DEFAULT_SORT);
    }

    @Test
    void usesDefaultSortWhenSortIsBlank() {
        assertThat(PageRequests.of(0, 10, "  ", DEFAULT_SORT, SORTABLE).getSort()).isEqualTo(DEFAULT_SORT);
    }

    @Test
    void sortsByFieldAscendingWithIdTieBreaker() {
        Pageable pageable = PageRequests.of(0, 10, "lastName", DEFAULT_SORT, SORTABLE);

        assertThat(pageable.getSort()).isEqualTo(Sort.by("lastName").and(Sort.by("id")));
    }

    @Test
    void sortsByFieldDescending() {
        Pageable pageable = PageRequests.of(0, 10, " lastName , DESC ", DEFAULT_SORT, SORTABLE);

        assertThat(pageable.getSort()).isEqualTo(Sort.by(Sort.Direction.DESC, "lastName").and(Sort.by("id")));
    }

    @Test
    void aliasExpandsToAllItsFieldsInRequestedDirection() {
        Map<String, Sort> aliases = Map.of("lastName", Sort.by("lastName", "firstName"));

        assertThat(PageRequests.parseSort("lastName,asc", DEFAULT_SORT, SORTABLE, aliases))
                .isEqualTo(Sort.by("lastName", "firstName", "id"));
        assertThat(PageRequests.parseSort("lastName,desc", DEFAULT_SORT, SORTABLE, aliases))
                .isEqualTo(Sort.by(Sort.Direction.DESC, "lastName", "firstName").and(Sort.by("id")));
    }

    @Test
    void descendingAliasReversesEachDirectionButKeepsNullsPosition() {
        Map<String, Sort> aliases = Map.of("lastName",
                Sort.by(Sort.Order.asc("lastName").nullsLast(), Sort.Order.desc("hireDate")));

        assertThat(PageRequests.parseSort("lastName,desc", DEFAULT_SORT, SORTABLE, aliases))
                .isEqualTo(Sort.by(Sort.Order.desc("lastName").nullsLast(), Sort.Order.asc("hireDate"),
                        Sort.Order.asc("id")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"lastName,", ",asc", ",", "lastName,asc,x", "LASTNAME", "firstName"})
    void rejectsMalformedSortAndFieldsUsedOnlyInsideAlias(String sort) {
        Map<String, Sort> aliases = Map.of("lastName", Sort.by("lastName", "firstName"));

        assertThatThrownBy(() -> PageRequests.parseSort(sort, DEFAULT_SORT, SORTABLE, aliases))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void doesNotDuplicateIdWhenSortingById() {
        Pageable pageable = PageRequests.of(0, 10, "id,desc", DEFAULT_SORT, SORTABLE);

        assertThat(pageable.getSort()).isEqualTo(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Test
    void acceptsMaxSize() {
        assertThat(PageRequests.of(0, PageRequests.MAX_SIZE, null, DEFAULT_SORT, SORTABLE).getPageSize())
                .isEqualTo(100);
    }

    @Test
    void rejectsNegativePage() {
        assertThatThrownBy(() -> PageRequests.of(-1, 10, null, DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Page must not be negative");
    }

    @Test
    void rejectsSizeOutOfRange() {
        assertThatThrownBy(() -> PageRequests.of(0, 0, null, DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Size must be between 1 and 100");
        assertThatThrownBy(() -> PageRequests.of(0, 101, null, DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void rejectsUnknownSortField() {
        assertThatThrownBy(() -> PageRequests.of(0, 10, "password", DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Cannot sort by: password");
    }

    @Test
    void rejectsInvalidDirection() {
        assertThatThrownBy(() -> PageRequests.of(0, 10, "lastName,up", DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Sort direction must be asc or desc");
    }

    @Test
    void rejectsTooManySortParts() {
        assertThatThrownBy(() -> PageRequests.of(0, 10, "lastName,asc,id", DEFAULT_SORT, SORTABLE))
                .isInstanceOf(InvalidRequestException.class);
    }
}
