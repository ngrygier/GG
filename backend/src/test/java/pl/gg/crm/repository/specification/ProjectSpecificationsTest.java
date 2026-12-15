package pl.gg.crm.repository.specification;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProjectSpecificationsTest {

    @Test
    void queryIsSplitIntoDistinctLowercaseTokensWithLimit() {
        assertThat(ProjectSpecifications.tokenize("  Blat   KUCHENNY blat ")).containsExactly("blat", "kuchenny");
        assertThat(ProjectSpecifications.tokenize("a b c d e f g")).hasSize(ProjectSpecifications.MAX_QUERY_TOKENS);
    }
}
