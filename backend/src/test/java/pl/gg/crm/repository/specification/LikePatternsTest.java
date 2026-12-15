package pl.gg.crm.repository.specification;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LikePatternsTest {

    @Test
    void valueIsTrimmedLowercasedAndWildcardsAreEscaped() {
        assertThat(LikePatterns.toContainsPattern("  50%_Off\\ ")).isEqualTo("%50\\%\\_off\\\\%");
    }
}
