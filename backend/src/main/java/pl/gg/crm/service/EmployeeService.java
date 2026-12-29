package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.employee.EmployeeCreateRequestDTO;
import pl.gg.crm.dto.employee.EmployeeCreatedResponseDTO;
import pl.gg.crm.dto.employee.EmployeeResponseDTO;
import pl.gg.crm.dto.employee.EmployeeUpdateRequestDTO;
import pl.gg.crm.dto.employee.PasswordResetResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.User;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.UserRepository;
import pl.gg.crm.validation.PhoneNumbers;

import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@Transactional
@RequiredArgsConstructor
public class EmployeeService {

    /** Newest first (ids come from a sequence). */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");

    /** Alphabetical order, used for {@code sort=lastName}. */
    public static final Sort NAME_SORT = Sort.by("lastName", "firstName");

    /** Expansions of sort fields, see {@link PageRequests#parseSort}. */
    public static final Map<String, Sort> SORT_ALIASES = Map.of("lastName", NAME_SORT);

    /**
     * Fields the employee list may be sorted by ({@code sort} request parameter): {@code id,desc} - newest first (default),
     * {@code id,asc} - oldest first, {@code lastName,asc} - alphabetically.
     */
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "firstName", "lastName", "hireDate", "position");

    private static final char LIKE_ESCAPE = '\\';

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final UserService userService;


    @Transactional(readOnly = true)
    public EmployeeResponseDTO getEmployeeById(Integer id) {
        return toDTO(findEmployeeOrThrow(id));
    }

    @Transactional(readOnly = true)
    public PageResponse<EmployeeResponseDTO> filterEmployees(
            String firstName,
            String lastName,
            EmployeeRole position,
            Pageable pageable
    ) {
        Specification<Employee> spec = Specification.unrestricted();

        if (hasText(firstName)) {
            spec = spec.and(containsIgnoreCase("firstName", firstName));
        }
        if (hasText(lastName)) {
            spec = spec.and(containsIgnoreCase("lastName", lastName));
        }
        if (position != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("position"), position));
        }

        return PageResponse.from(employeeRepository.findAll(spec, pageable), this::toDTO);
    }


    /**
     * Tworzy pracownika razem z kontem użytkownika w jednej transakcji: niepowodzenie którejkolwiek części
     * wycofuje obie.
     */
    public EmployeeCreatedResponseDTO createEmployee(EmployeeCreateRequestDTO dto) {
        UserService.NewAccount account = userService.createEmployeeAccount(dto.firstName(), dto.lastName(), dto.email());

        Employee employee = new Employee();
        employee.setUser(account.user());
        applyDetails(employee, dto.firstName(), dto.lastName(), dto.phoneNumber(), dto.hireDate(), dto.contractExpireDate(), dto.position());

        // saveAndFlush: naruszenie ograniczeń (np. równoległe utworzenie tego samego loginu) wychodzi tutaj, nie przy commicie.
        Employee saved = employeeRepository.saveAndFlush(employee);
        return new EmployeeCreatedResponseDTO(toDTO(saved), account.user().getUsername(), account.temporaryPassword());
    }


    public EmployeeResponseDTO updateEmployee(Integer id, EmployeeUpdateRequestDTO dto) {
        Employee employee = employeeRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        if (employee.getPosition() == EmployeeRole.OWNER && dto.position() != EmployeeRole.OWNER) {
            ensureOwnersRemain();
        }

        applyDetails(employee, dto.firstName(), dto.lastName(), dto.phoneNumber(), dto.hireDate(), dto.contractExpireDate(), dto.position());

        return toDTO(employee);
    }


    /**
     * Właściciel nadaje pracownikowi nowe hasło tymczasowe, np. gdy ten zapomniał hasła.
     * Własne hasło zmienia się przez {@code POST /auth/change-password}.
     */
    public PasswordResetResponseDTO resetPassword(Integer id, Integer currentUserId) {
        Employee employee = findEmployeeOrThrow(id);
        User user = employee.getUser();

        if (user.getId().equals(currentUserId)) {
            throw new BusinessRuleViolationException("Use change password to change your own password");
        }

        String temporaryPassword = userService.resetPassword(user);
        return new PasswordResetResponseDTO(user.getUsername(), temporaryPassword);
    }

    public void deleteEmployee(Integer id) {
        Employee employee = employeeRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        if (employee.getPosition() == EmployeeRole.OWNER) {
            throw new BusinessRuleViolationException("Owners cannot be deleted");
        }

        User user = employee.getUser();

        employeeRepository.delete(employee);
        employeeRepository.flush();
        userRepository.delete(user);
    }


    private Employee findEmployeeOrThrow(Integer id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
    }

    private void ensureOwnersRemain() {
        if (employeeRepository.findAllByPositionForUpdate(EmployeeRole.OWNER).size() <= 1) {
            throw new BusinessRuleViolationException("Cannot demote the last owner");
        }
    }

    private static void applyDetails(
            Employee employee,
            String firstName,
            String lastName,
            String phoneNumber,
            LocalDate hireDate,
            LocalDate contractExpireDate,
            EmployeeRole position
    ) {
        employee.setFirstName(firstName.trim());
        employee.setLastName(lastName.trim());
        employee.setPhoneNumber(PhoneNumbers.normalize(phoneNumber));
        employee.setHireDate(hireDate);
        employee.setContractExpireDate(contractExpireDate);
        employee.setPosition(position);
    }

    private static Specification<Employee> containsIgnoreCase(String field, String value) {
        String pattern = toContainsPattern(value);
        return (root, query, cb) -> cb.like(cb.lower(root.get(field)), pattern, LIKE_ESCAPE);
    }

    static String toContainsPattern(String value) {
        String escaped = value.trim()
                .toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private EmployeeResponseDTO toDTO(Employee employee) {
        return new EmployeeResponseDTO(
                employee.getId(),
                employee.getUser().getId(),
                employee.getFirstName(),
                employee.getLastName(),
                employee.getPhoneNumber(),
                employee.getHireDate(),
                employee.getPosition(),
                employee.getContractExpireDate()
        );
    }
}
