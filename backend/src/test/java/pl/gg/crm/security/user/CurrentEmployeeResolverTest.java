package pl.gg.crm.security.user;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.security.support.TestJwts;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class CurrentEmployeeResolverTest {

    @Mock
    private EmployeeRepository employeeRepository;

    private CurrentEmployeeResolver resolver() {
        return new CurrentEmployeeResolver(new CurrentUserIdResolver(TestJwts.DEFAULT_PROPERTIES), employeeRepository);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void employeeIsFoundByUserIdFromToken() {
        Employee employee = new Employee();
        employee.setId(5);
        given(employeeRepository.findByUser_Id(42)).willReturn(Optional.of(employee));
        authenticateWithSubject("42");

        // sub = id użytkownika (42), a nie id pracownika (5)
        assertThat(resolver().currentEmployee().getId()).isEqualTo(5);
    }

    @Test
    void userWithoutEmployeeProfileIsDenied() {
        given(employeeRepository.findByUser_Id(42)).willReturn(Optional.empty());
        authenticateWithSubject("42");

        assertThatThrownBy(() -> resolver().currentEmployee()).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void subjectOutOfIntegerRangeIsDenied() {
        authenticateWithSubject("99999999999");

        assertThatThrownBy(() -> resolver().currentEmployee()).isInstanceOf(AccessDeniedException.class);
        verify(employeeRepository, never()).findByUser_Id(anyInt());
    }

    @Test
    void nonJwtAuthenticationIsDenied() {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("user", null, "TASK_READ"));

        assertThatThrownBy(() -> resolver().currentEmployee()).isInstanceOf(AccessDeniedException.class);
        verify(employeeRepository, never()).findByUser_Id(anyInt());
    }

    @Test
    void missingAuthenticationIsDenied() {
        assertThatThrownBy(() -> resolver().currentEmployee()).isInstanceOf(AccessDeniedException.class);
    }

    private static void authenticateWithSubject(String subject) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "RS256")
                .subject(subject)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, List.of()));
    }
}
