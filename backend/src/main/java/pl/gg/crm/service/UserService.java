package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.entity.User;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.UserRepository;

import java.time.Instant;

/**
 * Konta użytkowników. Nie ma publicznej rejestracji: konto powstaje wyłącznie razem z pracownikiem
 * ({@link EmployeeService#createEmployee}), w tej samej transakcji.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TemporaryPasswordGenerator passwordGenerator;

    /**
     * Zakłada aktywne konto z wygenerowanym loginem i hasłem tymczasowym, które trzeba zmienić przy pierwszym logowaniu.
     * W bazie zapisywany jest tylko hash hasła; jawne hasło wraca wyłącznie w wyniku tej metody.
     */
    public NewAccount createEmployeeAccount(String firstName, String lastName, String email) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleViolationException("A user with this email already exists");
        }

        String username = UsernameGenerator.candidates(firstName, lastName).stream()
                .filter(candidate -> !userRepository.existsByUsername(candidate))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleViolationException(
                        "Cannot generate a unique username for this employee"));
        String temporaryPassword = passwordGenerator.generate();

        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(temporaryPassword));
        user.setEmail(email);
        user.setIsActive(true);
        user.setMustChangePassword(true);
        user.setCreatedAt(Instant.now());

        return new NewAccount(userRepository.save(user), temporaryPassword);
    }

    /**
     * Zmienia hasło po sprawdzeniu obecnego i zdejmuje wymóg zmiany hasła.
     */
    public User changePassword(Integer userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new InvalidRequestException("Current password is incorrect");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new InvalidRequestException("New password must differ from the current one");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        return user;
    }

    /**
     * Reset hasła przez właściciela: ustawia nowe hasło tymczasowe i znowu wymaga zmiany hasła przy logowaniu.
     * W bazie zapisywany jest tylko hash; jawne hasło wraca wyłącznie w wyniku tej metody.
     */
    public String resetPassword(User user) {
        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new BusinessRuleViolationException("User is set as inactive");
        }

        String temporaryPassword = passwordGenerator.generate();
        user.setPasswordHash(passwordEncoder.encode(temporaryPassword));
        user.setMustChangePassword(true);
        return temporaryPassword;
    }

    /** Nowe konto razem z jawnym hasłem tymczasowym (do jednorazowego przekazania pracownikowi). */
    public record NewAccount(User user, String temporaryPassword) {
    }
}
