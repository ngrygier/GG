package pl.gg.crm.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UsernameGeneratorTest {

    @Test
    void addsFirstNameLettersOneByOne() {
        assertThat(UsernameGenerator.candidates("Jan", "Kowalski"))
                .containsExactly("jkowalski", "jakowalski", "jankowalski");
    }

    @Test
    void replacesPolishDiacritics() {
        assertThat(UsernameGenerator.candidates("Łukasz", "Żółćńęśą").getFirst()).isEqualTo("lzolcnesa");
        assertThat(UsernameGenerator.candidates("ŚWIĘTOSŁAW", "GĘŚLĄ").getFirst()).isEqualTo("sgesla");
        assertThat(UsernameGenerator.candidates("Ździsław", "Łoś"))
                .containsExactly("zlos", "zdlos", "zdzlos", "zdzilos", "zdzislos", "zdzisllos", "zdzislalos", "zdzislawlos");
    }

    @Test
    void dropsSpacesHyphensAndApostrophes() {
        assertThat(UsernameGenerator.candidates(" Anna Maria ", "Nowak-Kowalska").getFirst()).isEqualTo("anowakkowalska");
        assertThat(UsernameGenerator.candidates("Sean", "O'Brien").getFirst()).isEqualTo("sobrien");
    }

    @Test
    void returnsNoCandidatesWhenNothingUsableRemains() {
        assertThat(UsernameGenerator.candidates("---", "Kowalski")).isEmpty();
        assertThat(UsernameGenerator.candidates("Jan", "  ")).isEmpty();
        assertThat(UsernameGenerator.candidates(null, "Kowalski")).isEmpty();
    }

    @Test
    void truncatesToColumnLengthWithoutDuplicates() {
        assertThat(UsernameGenerator.candidates("Jan", "x".repeat(60)))
                .containsExactly("j" + "x".repeat(49), "ja" + "x".repeat(48), "jan" + "x".repeat(47))
                .allSatisfy(candidate -> assertThat(candidate).hasSize(UsernameGenerator.MAX_LENGTH));
        // "ja" + "aaa..." przycięte do 50 znaków to to samo co "j" + "aaa..." - drugi raz nie jest proponowany.
        assertThat(UsernameGenerator.candidates("Jan", "a".repeat(60)))
                .containsExactly("j" + "a".repeat(49), "jan" + "a".repeat(47));
    }
}
