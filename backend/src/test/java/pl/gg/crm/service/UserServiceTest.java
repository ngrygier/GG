package pl.gg.crm.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import pl.gg.crm.entity.User;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.UserRepository;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    private static final String TEMPORARY_PASSWORD = "Tmp-Pass-1234";

    @Mock
    private UserRepository userRepository;

    @Mock
    private TemporaryPasswordGenerator passwordGenerator;

    // Prawdziwy BCrypt z minimalnym kosztem - sprawdzamy, że zapisywany jest hash, a nie jawne hasło.
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder, passwordGenerator);
    }

    // ---------- createEmployeeAccount ----------

    @Test
    void createsActiveAccountWithHashedTemporaryPassword() {
        when(userRepository.existsByEmailIgnoreCase("jan@example.com")).thenReturn(false);
        when(userRepository.existsByUsername("jkowalski")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn(TEMPORARY_PASSWORD);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserService.NewAccount account = userService.createEmployeeAccount("Jan", "Kowalski", "jan@example.com");

        User user = account.user();
        assertThat(account.temporaryPassword()).isEqualTo(TEMPORARY_PASSWORD);
        assertThat(user.getUsername()).isEqualTo("jkowalski");
        assertThat(user.getEmail()).isEqualTo("jan@example.com");
        assertThat(user.getIsActive()).isTrue();
        assertThat(user.getMustChangePassword()).isTrue();
        assertThat(user.getCreatedAt()).isNotNull();
        assertThat(user.getPasswordHash()).isNotEqualTo(TEMPORARY_PASSWORD).startsWith("$2");
        assertThat(passwordEncoder.matches(TEMPORARY_PASSWORD, user.getPasswordHash())).isTrue();
    }

    @Test
    void triesLongerFirstNamePrefixesWhenUsernameIsTaken() {
        when(userRepository.existsByUsername("jkowalski")).thenReturn(true);
        when(userRepository.existsByUsername("jakowalski")).thenReturn(true);
        when(userRepository.existsByUsername("jankowalski")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn(TEMPORARY_PASSWORD);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserService.NewAccount account = userService.createEmployeeAccount("Jan", "Kowalski", "jan@example.com");

        assertThat(account.user().getUsername()).isEqualTo("jankowalski");
    }

    @Test
    void handlesPolishCharactersInGeneratedUsername() {
        when(userRepository.existsByUsername("lzolc")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn(TEMPORARY_PASSWORD);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserService.NewAccount account = userService.createEmployeeAccount("Łucja", "Żółć", "lucja@example.com");

        assertThat(account.user().getUsername()).isEqualTo("lzolc");
    }

    @Test
    void failsWhenEveryUsernameVariantIsTaken() {
        when(userRepository.existsByUsername(anyString())).thenReturn(true);

        assertThatThrownBy(() -> userService.createEmployeeAccount("Jan", "Kowalski", "jan@example.com"))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Cannot generate a unique username for this employee");
        verify(userRepository, never()).save(any());
    }

    @Test
    void failsWhenNameHasNoUsableLetters() {
        assertThatThrownBy(() -> userService.createEmployeeAccount("---", "Kowalski", "jan@example.com"))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Cannot generate a unique username for this employee");
        verify(userRepository, never()).save(any());
    }

    @Test
    void rejectsEmailThatIsAlreadyUsed() {
        when(userRepository.existsByEmailIgnoreCase("jan@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.createEmployeeAccount("Jan", "Kowalski", "jan@example.com"))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("A user with this email already exists");
        verify(userRepository, never()).save(any());
    }

    // ---------- changePassword ----------

    @Test
    void changesPasswordAndClearsTheFlag() {
        User user = userWithPassword(TEMPORARY_PASSWORD);
        when(userRepository.findById(7)).thenReturn(Optional.of(user));

        User result = userService.changePassword(7, TEMPORARY_PASSWORD, "NewPassword123");

        assertThat(result.getMustChangePassword()).isFalse();
        assertThat(passwordEncoder.matches("NewPassword123", result.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches(TEMPORARY_PASSWORD, result.getPasswordHash())).isFalse();
    }

    @Test
    void rejectsWrongCurrentPassword() {
        User user = userWithPassword(TEMPORARY_PASSWORD);
        String originalHash = user.getPasswordHash();
        when(userRepository.findById(7)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> userService.changePassword(7, "wrong", "NewPassword123"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Current password is incorrect");
        assertThat(user.getPasswordHash()).isEqualTo(originalHash);
        assertThat(user.getMustChangePassword()).isTrue();
    }

    @Test
    void rejectsReusingTheCurrentPassword() {
        when(userRepository.findById(7)).thenReturn(Optional.of(userWithPassword(TEMPORARY_PASSWORD)));

        assertThatThrownBy(() -> userService.changePassword(7, TEMPORARY_PASSWORD, TEMPORARY_PASSWORD))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("New password must differ from the current one");
    }

    @Test
    void throwsNotFoundForMissingUser() {
        when(userRepository.findById(7)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.changePassword(7, "a", "NewPassword123"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ---------- resetPassword ----------

    @Test
    void resetsPasswordToNewTemporaryOneAndRequiresChange() {
        User user = userWithPassword("OldPassword123");
        user.setIsActive(true);
        user.setMustChangePassword(false);
        when(passwordGenerator.generate()).thenReturn(TEMPORARY_PASSWORD);

        String result = userService.resetPassword(user);

        assertThat(result).isEqualTo(TEMPORARY_PASSWORD);
        assertThat(user.getMustChangePassword()).isTrue();
        assertThat(passwordEncoder.matches(TEMPORARY_PASSWORD, user.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("OldPassword123", user.getPasswordHash())).isFalse();
    }

    @Test
    void rejectsResettingPasswordOfInactiveUser() {
        User user = userWithPassword("OldPassword123");
        user.setIsActive(false);
        String originalHash = user.getPasswordHash();

        assertThatThrownBy(() -> userService.resetPassword(user))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("User is set as inactive");
        assertThat(user.getPasswordHash()).isEqualTo(originalHash);
        verify(passwordGenerator, never()).generate();
    }

    private User userWithPassword(String rawPassword) {
        User user = new User();
        user.setId(7);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setMustChangePassword(true);
        return user;
    }
}
