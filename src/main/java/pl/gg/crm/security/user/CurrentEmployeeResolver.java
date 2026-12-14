package pl.gg.crm.security.user;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.repository.EmployeeRepository;

/**
 * Ustala pracownika zalogowanego użytkownika. {@code sub} w JWT to id UŻYTKOWNIKA ({@code users.user_id}),
 * więc pracownika szukamy po {@code employees.user_id} - id użytkownika i pracownika nie są tym samym.
 *
 * <p>Fail-closed: brak uwierzytelnienia JWT, niepoprawne id albo konto bez profilu pracownika kończy się
 * {@link AccessDeniedException} (403).
 */
@Component
@RequiredArgsConstructor
public class CurrentEmployeeResolver {

    private final CurrentUserIdResolver userIdResolver;
    private final EmployeeRepository employeeRepository;

    public Employee currentEmployee() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return userIdResolver.resolveUserId(authentication)
                .filter(userId -> userId >= Integer.MIN_VALUE && userId <= Integer.MAX_VALUE)
                .flatMap(userId -> employeeRepository.findByUser_Id(userId.intValue()))
                .orElseThrow(() -> new AccessDeniedException("The current user has no employee profile"));
    }
}
