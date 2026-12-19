package pl.gg.crm.repository.specification;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OfferSpecificationsTest {

    @Test
    void queryIsSplitIntoDistinctLowercaseTokensWithLimit() {
        assertThat(OfferSpecifications.tokenize("  OF/12   Kowalski of/12 ")).containsExactly("of/12", "kowalski");
        assertThat(OfferSpecifications.tokenize("a b c d e f g")).hasSize(OfferSpecifications.MAX_QUERY_TOKENS);
    }
}
