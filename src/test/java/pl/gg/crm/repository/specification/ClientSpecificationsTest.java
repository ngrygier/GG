package pl.gg.crm.repository.specification;

import org.junit.jupiter.api.Test;
import pl.gg.crm.dto.client.ClientFilter;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Logika pomocnicza bez bazy. Same zapytania są sprawdzane na lokalnym PostgreSQL (brak Testcontainers w projekcie).
 */
class ClientSpecificationsTest {

    @Test
    void queryIsSplitIntoDistinctLowercaseTokensWithLimit() {
        assertThat(ClientSpecifications.tokenize("  Kowalski   KRAKÓW kowalski "))
                .containsExactly("kowalski", "kraków");
        assertThat(ClientSpecifications.tokenize("a b c d e f g")).hasSize(ClientSpecifications.MAX_QUERY_TOKENS);
    }

    @Test
    void onlyPhoneLikeTokensAreMatchedAgainstPhoneNumbers() {
        assertThat(ClientSpecifications.looksLikePhoneNumber("600123")).isTrue();
        assertThat(ClientSpecifications.looksLikePhoneNumber("+48600")).isTrue();
        assertThat(ClientSpecifications.looksLikePhoneNumber("600-123")).isTrue();
        assertThat(ClientSpecifications.looksLikePhoneNumber("(12)345")).isTrue();
        assertThat(ClientSpecifications.looksLikePhoneNumber("b2b")).isFalse();
        assertThat(ClientSpecifications.looksLikePhoneNumber("ul.5")).isFalse();
        assertThat(ClientSpecifications.looksLikePhoneNumber("m2")).isFalse();
        assertThat(ClientSpecifications.looksLikePhoneNumber("12")).isFalse();
    }

    @Test
    void likeWildcardsFromUserInputAreEscaped() {
        assertThat(ClientSpecifications.escapeLike("50%_off\\")).isEqualTo("50\\%\\_off\\\\");
    }

    @Test
    void emptyFilterGivesSpecification() {
        assertThat(ClientSpecifications.fromFilter(ClientFilter.empty())).isNotNull();
    }
}
