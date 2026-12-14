package pl.gg.crm.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.groups.Tuple.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmployeeServiceTest {

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserService userService;

    private EmployeeService employeeService;

    @BeforeEach
    void setUp() {
        employeeService = new EmployeeService(employeeRepository, userRepository, userService);
    }

    // ---------- Create ----------

    @Test
    void createsEmployeeTogetherWithUserAccount() {
        User user = user(7);
        user.setUsername("alovelace");
        when(userService.createEmployeeAccount("Ada", "Lovelace", "ada@example.com"))
                .thenReturn(new UserService.NewAccount(user, "Tmp-Pass-1234"));
        when(employeeRepository.saveAndFlush(any(Employee.class))).thenAnswer(invocation -> {
            Employee employee = invocation.getArgument(0);
            employee.setId(11);
            return employee;
        });

        EmployeeCreatedResponseDTO result = employeeService.createEmployee(createRequest());

        assertThat(result.employee().id()).isEqualTo(11);
        assertThat(result.employee().userId()).isEqualTo(7);
        assertThat(result.employee().firstName()).isEqualTo("Ada");
        assertThat(result.employee().position()).isEqualTo(EmployeeRole.OFFICE_WORKER);
        assertThat(result.username()).isEqualTo("alovelace");
        assertThat(result.temporaryPassword()).isEqualTo("Tmp-Pass-1234");
        ArgumentCaptor<Employee> employee = ArgumentCaptor.forClass(Employee.class);
        verify(employeeRepository).saveAndFlush(employee.capture());
        assertThat(employee.getValue().getUser()).isSameAs(user);
    }

    @Test
    void trimsTextFieldsAndNormalizesPhoneOnCreate() {
        when(userService.createEmployeeAccount(any(), any(), any()))
                .thenReturn(new UserService.NewAccount(user(7), "Tmp-Pass-1234"));
        when(employeeRepository.saveAndFlush(any(Employee.class))).thenAnswer(invocation -> invocation.getArgument(0));

        EmployeeCreatedResponseDTO result = employeeService.createEmployee(new EmployeeCreateRequestDTO(
                "  Ada ", " Lovelace  ", "ada@example.com", " +48 600-111-111 ",
                LocalDate.of(2020, 1, 1), EmployeeRole.OFFICE_WORKER));

        assertThat(result.employee().firstName()).isEqualTo("Ada");
        assertThat(result.employee().lastName()).isEqualTo("Lovelace");
        assertThat(result.employee().phoneNumber()).isEqualTo("+48600111111");
    }

    @Test
    void doesNotCreateEmployeeWhenAccountCannotBeCreated() {
        when(userService.createEmployeeAccount(any(), any(), any()))
                .thenThrow(new BusinessRuleViolationException("A user with this email already exists"));

        assertThatThrownBy(() -> employeeService.createEmployee(createRequest()))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("A user with this email already exists");
        verify(employeeRepository, never()).saveAndFlush(any());
    }

    // ---------- Read ----------

    @Test
    void returnsAllEmployeesSorted() {
        when(employeeRepository.findAll(EmployeeService.DEFAULT_SORT))
                .thenReturn(List.of(employee(11, user(7), EmployeeRole.OFFICE_WORKER)));

        assertThat(employeeService.getAllEmployees())
                .extracting(EmployeeResponseDTO::id, EmployeeResponseDTO::userId)
                .containsExactly(tuple(11, 7));
    }

    @Test
    void returnsEmployeeById() {
        when(employeeRepository.findById(11))
                .thenReturn(Optional.of(employee(11, user(7), EmployeeRole.OFFICE_WORKER)));

        assertThat(employeeService.getEmployeeById(11).id()).isEqualTo(11);
    }

    @Test
    void throwsNotFoundForMissingEmployee() {
        when(employeeRepository.findById(11)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.getEmployeeById(11))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Employee not found");
    }

    @Test
    void filtersWithSpecificationAndReturnsRequestedPage() {
        Pageable pageable = PageRequest.of(1, 2, EmployeeService.DEFAULT_SORT);
        when(employeeRepository.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(employee(11, user(7), EmployeeRole.OFFICE_WORKER)), pageable, 3));

        PageResponse<EmployeeResponseDTO> result =
                employeeService.filterEmployees("ad", "  ", EmployeeRole.OFFICE_WORKER, pageable);

        assertThat(result.content()).extracting(EmployeeResponseDTO::id).containsExactly(11);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(2);
        assertThat(result.totalElements()).isEqualTo(3);
        assertThat(result.totalPages()).isEqualTo(2);
        assertThat(result.last()).isTrue();
    }

    @Test
    void filtersWithoutAnyCriteria() {
        Pageable pageable = PageRequest.of(0, 10, EmployeeService.DEFAULT_SORT);
        when(employeeRepository.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(Page.empty(pageable));

        PageResponse<EmployeeResponseDTO> result = employeeService.filterEmployees(null, null, null, pageable);

        assertThat(result.content()).isEmpty();
        assertThat(result.totalElements()).isZero();
    }

    @Test
    void buildsTrimmedLowerCaseContainsPattern() {
        assertThat(EmployeeService.toContainsPattern("  AdA ")).isEqualTo("%ada%");
    }

    @Test
    void escapesLikeWildcardsInSearchText() {
        assertThat(EmployeeService.toContainsPattern("50%_a\\b")).isEqualTo("%50\\%\\_a\\\\b%");
    }

    // ---------- Update ----------

    @Test
    void updatesEmployeeWithoutReplacingUserOrCallingSave() {
        Employee employee = employee(11, user(7), EmployeeRole.OFFICE_WORKER);
        when(employeeRepository.findByIdForUpdate(11)).thenReturn(Optional.of(employee));

        EmployeeResponseDTO result = employeeService.updateEmployee(11,
                updateRequest("Grace", EmployeeRole.PRODUCTION_WORKER));

        assertThat(result.userId()).isEqualTo(7);
        assertThat(result.firstName()).isEqualTo("Grace");
        assertThat(result.position()).isEqualTo(EmployeeRole.PRODUCTION_WORKER);
        verify(employeeRepository, never()).save(any());
        verify(employeeRepository, never()).findAllByPositionForUpdate(any());
    }

    @Test
    void throwsNotFoundWhenUpdatingMissingEmployee() {
        when(employeeRepository.findByIdForUpdate(11)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.updateEmployee(11, updateRequest("Grace", EmployeeRole.OWNER)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rejectsDemotingTheLastOwner() {
        Employee owner = employee(1, user(1), EmployeeRole.OWNER);
        when(employeeRepository.findByIdForUpdate(1)).thenReturn(Optional.of(owner));
        when(employeeRepository.findAllByPositionForUpdate(EmployeeRole.OWNER)).thenReturn(List.of(owner));

        assertThatThrownBy(() -> employeeService.updateEmployee(1, updateRequest("Ada", EmployeeRole.OFFICE_WORKER)))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Cannot demote the last owner");
        assertThat(owner.getPosition()).isEqualTo(EmployeeRole.OWNER);
    }

    @Test
    void allowsDemotingAnOwnerWhenAnotherOwnerRemains() {
        Employee owner = employee(1, user(1), EmployeeRole.OWNER);
        Employee otherOwner = employee(2, user(2), EmployeeRole.OWNER);
        when(employeeRepository.findByIdForUpdate(1)).thenReturn(Optional.of(owner));
        when(employeeRepository.findAllByPositionForUpdate(EmployeeRole.OWNER)).thenReturn(List.of(owner, otherOwner));

        EmployeeResponseDTO result = employeeService.updateEmployee(1, updateRequest("Ada", EmployeeRole.OFFICE_WORKER));

        assertThat(result.position()).isEqualTo(EmployeeRole.OFFICE_WORKER);
    }

    @Test
    void allowsUpdatingTheLastOwnerWhenStayingOwner() {
        Employee owner = employee(1, user(1), EmployeeRole.OWNER);
        when(employeeRepository.findByIdForUpdate(1)).thenReturn(Optional.of(owner));

        EmployeeResponseDTO result = employeeService.updateEmployee(1, updateRequest("Grace", EmployeeRole.OWNER));

        assertThat(result.firstName()).isEqualTo("Grace");
        verify(employeeRepository, never()).findAllByPositionForUpdate(any());
    }

    // ---------- Reset password ----------

    @Test
    void resetsPasswordOfAnotherEmployee() {
        User user = user(7);
        user.setUsername("alovelace");
        when(employeeRepository.findById(3)).thenReturn(Optional.of(employee(3, user, EmployeeRole.OFFICE_WORKER)));
        when(userService.resetPassword(user)).thenReturn("Tmp-Pass-1234");

        PasswordResetResponseDTO result = employeeService.resetPassword(3, 1);

        assertThat(result.username()).isEqualTo("alovelace");
        assertThat(result.temporaryPassword()).isEqualTo("Tmp-Pass-1234");
    }

    @Test
    void rejectsResettingOwnPassword() {
        User user = user(7);
        when(employeeRepository.findById(3)).thenReturn(Optional.of(employee(3, user, EmployeeRole.OWNER)));

        assertThatThrownBy(() -> employeeService.resetPassword(3, 7))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Use change password to change your own password");
        verify(userService, never()).resetPassword(any());
    }

    @Test
    void throwsWhenResettingPasswordOfMissingEmployee() {
        when(employeeRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.resetPassword(99, 1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Employee not found");
    }

    // ---------- Delete ----------

    @Test
    void deletesEmployeeAndThenTheirUserAccount() {
        User user = user(7);
        Employee employee = employee(11, user, EmployeeRole.PRODUCTION_WORKER);
        when(employeeRepository.findByIdForUpdate(11)).thenReturn(Optional.of(employee));

        employeeService.deleteEmployee(11);

        InOrder order = inOrder(employeeRepository, userRepository);
        order.verify(employeeRepository).delete(employee);
        order.verify(employeeRepository).flush();
        order.verify(userRepository).delete(user);
    }

    @Test
    void neverDeletesAnOwner() {
        Employee owner = employee(1, user(1), EmployeeRole.OWNER);
        when(employeeRepository.findByIdForUpdate(1)).thenReturn(Optional.of(owner));

        assertThatThrownBy(() -> employeeService.deleteEmployee(1))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Owners cannot be deleted");
        verify(employeeRepository, never()).delete((Employee)any());
        verify(userRepository, never()).delete(any());
    }

    @Test
    void throwsNotFoundWhenDeletingMissingEmployee() {
        when(employeeRepository.findByIdForUpdate(11)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.deleteEmployee(11))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(employeeRepository, never()).delete((Employee) any());
        verify(userRepository, never()).delete(any());
    }

    // ---------- Fixtures ----------

    private static EmployeeCreateRequestDTO createRequest() {
        return new EmployeeCreateRequestDTO("Ada", "Lovelace", "ada@example.com", "600111111",
                LocalDate.of(2020, 1, 1), EmployeeRole.OFFICE_WORKER);
    }

    private static EmployeeUpdateRequestDTO updateRequest(String firstName, EmployeeRole position) {
        return new EmployeeUpdateRequestDTO(firstName, "Hopper", "222", LocalDate.of(2020, 2, 2), position);
    }

    private static User user(Integer id) {
        User user = new User();
        user.setId(id);
        user.setIsActive(true);
        return user;
    }

    private static Employee employee(Integer id, User user, EmployeeRole position) {
        Employee employee = new Employee();
        employee.setId(id);
        employee.setUser(user);
        employee.setFirstName("Ada");
        employee.setLastName("Lovelace");
        employee.setPhoneNumber("111");
        employee.setHireDate(LocalDate.of(2020, 1, 1));
        employee.setPosition(position);
        return employee;
    }
}
