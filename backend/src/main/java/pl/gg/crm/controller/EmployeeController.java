package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.employee.EmployeeCreateRequestDTO;
import pl.gg.crm.dto.employee.EmployeeCreatedResponseDTO;
import pl.gg.crm.dto.employee.EmployeeResponseDTO;
import pl.gg.crm.dto.employee.EmployeeUpdateRequestDTO;
import pl.gg.crm.dto.employee.PasswordResetResponseDTO;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.security.user.CurrentUserIdResolver;
import pl.gg.crm.service.EmployeeService;

import java.net.URI;

@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;
    private final CurrentUserIdResolver currentUserIdResolver;

    @GetMapping
    @PreAuthorize("hasAuthority('EMPLOYEE_READ')")
    public PageResponse<EmployeeResponseDTO> getEmployees(
            @RequestParam(required = false) String firstName,
            @RequestParam(required = false) String lastName,
            @RequestParam(required = false) EmployeeRole position,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        Pageable pageable = PageRequests.of(
                page, size, sort, EmployeeService.DEFAULT_SORT, EmployeeService.SORTABLE_FIELDS,
                EmployeeService.SORT_ALIASES);
        return employeeService.filterEmployees(firstName, lastName, position, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('EMPLOYEE_READ')")
    public EmployeeResponseDTO getEmployee(@PathVariable Integer id) {
        return employeeService.getEmployeeById(id);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('EMPLOYEE_CREATE')")
    public ResponseEntity<EmployeeCreatedResponseDTO> createEmployee(@Valid @RequestBody EmployeeCreateRequestDTO request) {
        EmployeeCreatedResponseDTO created = employeeService.createEmployee(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.employee().id())
                .toUri();
        // Odpowiedź zawiera hasło tymczasowe - nie może trafić do żadnego cache.
        return ResponseEntity.created(location)
                .cacheControl(CacheControl.noStore())
                .body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('EMPLOYEE_UPDATE')")
    public EmployeeResponseDTO updateEmployee(
            @PathVariable Integer id,
            @Valid @RequestBody EmployeeUpdateRequestDTO request
    ) {
        return employeeService.updateEmployee(id, request);
    }

    /** Nowe hasło tymczasowe dla pracownika (np. gdy zapomniał hasła); przy logowaniu musi je zmienić. */
    @PostMapping("/{id}/reset-password")
    @PreAuthorize("hasAuthority('EMPLOYEE_UPDATE')")
    public ResponseEntity<PasswordResetResponseDTO> resetPassword(@PathVariable Integer id,
                                                                  Authentication authentication) {
        Integer currentUserId = currentUserIdResolver.resolveUserId(authentication)
                .map(Math::toIntExact)
                .orElseThrow(() -> new InsufficientAuthenticationException("Access token does not identify a user"));
        // Odpowiedź zawiera hasło tymczasowe - nie może trafić do żadnego cache.
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(employeeService.resetPassword(id, currentUserId));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('EMPLOYEE_DELETE')")
    public ResponseEntity<Void> deleteEmployee(@PathVariable Integer id) {
        employeeService.deleteEmployee(id);
        return ResponseEntity.noContent().build();
    }
}
