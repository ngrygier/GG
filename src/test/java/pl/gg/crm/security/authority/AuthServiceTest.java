package pl.gg.crm.security.authority;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import pl.gg.crm.entity.CustomUserDetails;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.User;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.repository.UserRepository;
import pl.gg.crm.security.authority.dto.LoginResponse;
import pl.gg.crm.security.jwt.JwtSigningProperties;
import pl.gg.crm.security.support.TestJwts;
import pl.gg.crm.service.UserService;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private JwtEncoder jwtEncoder;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserService userService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        JwtSigningProperties signing =
                new JwtSigningProperties(new ByteArrayResource(new byte[0]), new ByteArrayResource(new byte[0]), "test-kid");
        authService = new AuthService(jwtEncoder, TestJwts.DEFAULT_PROPERTIES, signing, userRepository, userService);
        when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(
                Jwt.withTokenValue("signed-token").header("alg", "RS256").claim("sub", "7").build());
    }

    @Test
    void issuesFullTokenForRegularLogin() {
        User user = user(EmployeeRole.PRODUCTION_WORKER, false);
        when(userRepository.findByUsername("jkowalski")).thenReturn(Optional.of(user));

        LoginResponse response = authService.login(authenticationOf(user));

        assertThat(response.accessToken()).isEqualTo("signed-token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.passwordChangeRequired()).isFalse();
        JwtClaimsSet claims = encodedClaims();
        assertThat(claims.getSubject()).isEqualTo("7");
        assertThat(claims.<List<String>>getClaim("roles")).containsExactly("PRODUCTION_WORKER");
        assertThat(claims.<List<String>>getClaim("permissions"))
                .containsExactlyInAnyOrder("PROJECT_READ", "TASK_READ", "TASK_COMPLETE", "ANNOUNCEMENT_READ");
    }

    @Test
    void issuesPasswordChangeOnlyTokenForTemporaryPassword() {
        User user = user(EmployeeRole.OWNER, true);
        when(userRepository.findByUsername("jkowalski")).thenReturn(Optional.of(user));

        LoginResponse response = authService.login(authenticationOf(user));

        assertThat(response.passwordChangeRequired()).isTrue();
        JwtClaimsSet claims = encodedClaims();
        assertThat(claims.<List<String>>getClaim("roles")).isEmpty();
        assertThat(claims.<List<String>>getClaim("permissions"))
                .containsExactly(AuthorityMapper.PASSWORD_CHANGE_REQUIRED);
    }

    @Test
    void issuesFullTokenAfterPasswordChange() {
        User user = user(EmployeeRole.OFFICE_WORKER, false);
        when(userService.changePassword(7, "Tmp-Pass-1234", "NewPassword123")).thenReturn(user);

        LoginResponse response = authService.changePassword(7, "Tmp-Pass-1234", "NewPassword123");

        assertThat(response.passwordChangeRequired()).isFalse();
        JwtClaimsSet claims = encodedClaims();
        assertThat(claims.<List<String>>getClaim("roles")).containsExactly("OFFICE_WORKER");
        assertThat(claims.<List<String>>getClaim("permissions"))
                .contains("CLIENT_READ", "EMPLOYEE_READ")
                .doesNotContain(AuthorityMapper.PASSWORD_CHANGE_REQUIRED);
    }

    private JwtClaimsSet encodedClaims() {
        ArgumentCaptor<JwtEncoderParameters> parameters = ArgumentCaptor.forClass(JwtEncoderParameters.class);
        verify(jwtEncoder).encode(parameters.capture());
        assertThat(parameters.getValue().getJwsHeader().getKeyId()).isEqualTo("test-kid");
        return parameters.getValue().getClaims();
    }

    private static Authentication authenticationOf(User user) {
        CustomUserDetails details = new CustomUserDetails(user);
        return UsernamePasswordAuthenticationToken.authenticated(details, null, details.getAuthorities());
    }

    private static User user(EmployeeRole position, boolean mustChangePassword) {
        User user = new User();
        user.setId(7);
        user.setUsername("jkowalski");
        user.setIsActive(true);
        user.setMustChangePassword(mustChangePassword);
        Employee employee = new Employee();
        employee.setUser(user);
        employee.setPosition(position);
        user.setEmployee(employee);
        return user;
    }
}
