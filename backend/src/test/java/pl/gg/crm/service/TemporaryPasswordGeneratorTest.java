package pl.gg.crm.service;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class TemporaryPasswordGeneratorTest {

    private final TemporaryPasswordGenerator generator = new TemporaryPasswordGenerator();

    @RepeatedTest(50)
    void containsEveryCharacterClass() {
        String password = generator.generate();

        assertThat(password).hasSize(TemporaryPasswordGenerator.LENGTH);
        assertThat(password.chars().anyMatch(c -> TemporaryPasswordGenerator.LOWER.indexOf(c) >= 0)).isTrue();
        assertThat(password.chars().anyMatch(c -> TemporaryPasswordGenerator.UPPER.indexOf(c) >= 0)).isTrue();
        assertThat(password.chars().anyMatch(c -> TemporaryPasswordGenerator.DIGITS.indexOf(c) >= 0)).isTrue();
        assertThat(password.chars().anyMatch(c -> TemporaryPasswordGenerator.SPECIAL.indexOf(c) >= 0)).isTrue();
    }

    @Test
    void satisfiesTheChangePasswordPolicy() {
        String password = generator.generate();

        assertThat(password).matches("(?=.*\\p{Ll})(?=.*\\p{Lu})(?=.*\\d).{12,72}");
    }

    @Test
    void generatesDifferentPasswords() {
        Set<String> passwords = new HashSet<>();
        IntStream.range(0, 1000).forEach(i -> passwords.add(generator.generate()));

        assertThat(passwords).hasSize(1000);
    }
}
