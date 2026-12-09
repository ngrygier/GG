package pl.gg.crm.common.pagination;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PageResponseTest {

    @Test
    void copiesPageMetadata() {
        PageResponse<String> response = PageResponse.from(
                new PageImpl<>(List.of("c", "d"), PageRequest.of(1, 2), 5));

        assertThat(response.content()).containsExactly("c", "d");
        assertThat(response.page()).isEqualTo(1);
        assertThat(response.size()).isEqualTo(2);
        assertThat(response.totalElements()).isEqualTo(5);
        assertThat(response.totalPages()).isEqualTo(3);
        assertThat(response.first()).isFalse();
        assertThat(response.last()).isFalse();
        assertThat(response.hasNext()).isTrue();
        assertThat(response.hasPrevious()).isTrue();
    }

    @Test
    void mapsContentWithMapper() {
        PageResponse<String> response = PageResponse.from(
                new PageImpl<>(List.of(1, 2), PageRequest.of(0, 10), 2), n -> "#" + n);

        assertThat(response.content()).containsExactly("#1", "#2");
        assertThat(response.first()).isTrue();
        assertThat(response.last()).isTrue();
        assertThat(response.hasNext()).isFalse();
    }

    @Test
    void handlesEmptyPage() {
        PageResponse<String> response = PageResponse.from(new PageImpl<>(List.of(), PageRequest.of(0, 10), 0));

        assertThat(response.content()).isEmpty();
        assertThat(response.totalElements()).isZero();
        assertThat(response.totalPages()).isZero();
    }
}
