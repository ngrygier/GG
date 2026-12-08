package pl.gg.crm.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Losowe hasło tymczasowe dla nowego konta: {@value #LENGTH} znaków z {@link SecureRandom},
 * co najmniej jedna mała litera, wielka litera, cyfra i znak specjalny.
 * Pominięte są znaki łatwe do pomylenia przy przepisywaniu (0/O, 1/l/I).
 */
@Component
public class TemporaryPasswordGenerator {

    static final int LENGTH = 16;

    static final String LOWER = "abcdefghijkmnopqrstuvwxyz";
    static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    static final String DIGITS = "23456789";
    static final String SPECIAL = "!@#$%^&*-_=+?";
    private static final String ALL = LOWER + UPPER + DIGITS + SPECIAL;

    private final SecureRandom random = new SecureRandom();

    public String generate() {
        List<Character> chars = new ArrayList<>(LENGTH);
        chars.add(randomChar(LOWER));
        chars.add(randomChar(UPPER));
        chars.add(randomChar(DIGITS));
        chars.add(randomChar(SPECIAL));
        while (chars.size() < LENGTH) {
            chars.add(randomChar(ALL));
        }
        Collections.shuffle(chars, random);
        StringBuilder password = new StringBuilder(LENGTH);
        chars.forEach(password::append);
        return password.toString();
    }

    private char randomChar(String alphabet) {
        return alphabet.charAt(random.nextInt(alphabet.length()));
    }
}
