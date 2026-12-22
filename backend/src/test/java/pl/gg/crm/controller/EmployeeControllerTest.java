package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.employee.EmployeeCreateRequestDTO;
import pl.gg.crm.dto.employee.EmployeeCreatedResponseDTO;
import pl.gg.crm.dto.employee.EmployeeResponseDTO;
import pl.gg.crm.dto.employee.EmployeeUpdateRequestDTO;
import pl.gg.crm.dto.employee.PasswordResetResponseDTO;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.GlobalExceptionHandler;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.security.user.CurrentUserIdResolver;
import pl.gg.crm.service.EmployeeService;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = EmployeeController.class)
@Import({SecurityTestConfig.class, GlobalExceptionHandler.class})
class EmployeeControllerTest {

    private static final String VALID_CREATE_BODY = """
            {"firstName": "Ada", "lastName": "Lovelace", "email": "ada@example.com",
             "phoneNumber": "600111111", "hireDate": "2020-01-01", "position": "OFFICE_WORKER"}
            """;

    private static final String VALID_UPDATE_BODY = """
            {"firstName": "Grace", "lastName": "Hopper",
             "phoneNumber": "600222222", "hireDate": "2020-02-02", "position": "PRODUCTION_WORKER"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private EmployeeService employeeService;

    @MockitoBean
    private CurrentUserIdResolver currentUserIdResolver;



    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void listsFirstPageNewestFirstWhenNoParamsGiven() throws Exception {
        Pageable expected = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "id"));
        when(employeeService.filterEmployees(null, null, null, expected)).thenReturn(page(expected, employee(11)));

        mvc.perform(get("/api/employees"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(11))
                .andExpect(jsonPath("$.content[0].userId").value(7))
                .andExpect(jsonPath("$.content[0].firstName").value("Ada"))
                .andExpect(jsonPath("$.content[0].hireDate").value("2020-01-01"))
                .andExpect(jsonPath("$.content[0].position").value("OFFICE_WORKER"))
                .andExpect(jsonPath("$.content[0].contractExpireDate").value("2021-12-31"))
                .andExpect(jsonPath("$.content[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.content[0].user").doesNotExist())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void passesCombinedFiltersAndPagingToService() throws Exception {
        Pageable expected = PageRequest.of(2, 5, Sort.by(Sort.Direction.DESC, "hireDate").and(Sort.by("id")));
        when(employeeService.filterEmployees("ad", "love", EmployeeRole.OFFICE_WORKER, expected))
                .thenReturn(page(expected, employee(11)));

        mvc.perform(get("/api/employees")
                        .param("firstName", "ad")
                        .param("lastName", "love")
                        .param("position", "OFFICE_WORKER")
                        .param("page", "2")
                        .param("size", "5")
                        .param("sort", "hireDate,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(5));

        verify(employeeService).filterEmployees("ad", "love", EmployeeRole.OFFICE_WORKER, expected);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void searchesByLastNameOnly() throws Exception {
        Pageable expected = PageRequest.of(0, 10, EmployeeService.DEFAULT_SORT);
        when(employeeService.filterEmployees(null, "LOVE", null, expected)).thenReturn(page(expected, employee(11)));

        mvc.perform(get("/api/employees").param("lastName", "LOVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(11));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void rejectsUnknownPosition() throws Exception {
        mvc.perform(get("/api/employees").param("position", "CEO"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void sortsFromNewestOldestAndAlphabetically() throws Exception {
        Pageable newest = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "id"));
        Pageable oldest = PageRequest.of(0, 10, Sort.by("id"));
        Pageable byName = PageRequest.of(0, 10, Sort.by("lastName", "firstName", "id"));

        mvc.perform(get("/api/employees").param("sort", "id,desc")).andExpect(status().isOk());
        verify(employeeService).filterEmployees(null, null, null, newest);
        mvc.perform(get("/api/employees").param("sort", "id,asc")).andExpect(status().isOk());
        verify(employeeService).filterEmployees(null, null, null, oldest);
        mvc.perform(get("/api/employees").param("sort", "lastName,asc")).andExpect(status().isOk());
        verify(employeeService).filterEmployees(null, null, null, byName);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void onlyLastNameSortIsExpanded() throws Exception {
        Pageable byNameDescending = PageRequest.of(0, 10,
                Sort.by(Sort.Direction.DESC, "lastName", "firstName").and(Sort.by("id")));
        Pageable byFirstName = PageRequest.of(0, 10, Sort.by("firstName", "id"));

        mvc.perform(get("/api/employees").param("sort", "lastName,desc")).andExpect(status().isOk());
        verify(employeeService).filterEmployees(null, null, null, byNameDescending);
        mvc.perform(get("/api/employees").param("sort", "firstName")).andExpect(status().isOk());
        verify(employeeService).filterEmployees(null, null, null, byFirstName);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void rejectsInvalidPagingParams() throws Exception {
        mvc.perform(get("/api/employees").param("page", "-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/employees").param("size", "0")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/employees").param("size", "101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/employees").param("sort", "phoneNumber")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/employees").param("sort", "lastName,up")).andExpect(status().isBadRequest());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void returnsEmployeeById() throws Exception {
        when(employeeService.getEmployeeById(11)).thenReturn(employee(11));

        mvc.perform(get("/api/employees/11"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(11));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void returns404ForMissingEmployee() throws Exception {
        when(employeeService.getEmployeeById(99)).thenThrow(new ResourceNotFoundException("Employee not found"));

        mvc.perform(get("/api/employees/99"))
                .andExpect(status().isNotFound())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PROBLEM_JSON_VALUE))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Employee not found"));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_READ")
    void returns400ForNonNumericId() throws Exception {
        mvc.perform(get("/api/employees/abc"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(employeeService);
    }

    // ---------- POST /api/employees ----------

    @Test
    @WithMockUser(authorities = "EMPLOYEE_CREATE")
    void createsEmployee() throws Exception {
        when(employeeService.createEmployee(any(EmployeeCreateRequestDTO.class)))
                .thenReturn(new EmployeeCreatedResponseDTO(employee(11), "alovelace", "Tmp-Pass-1234"));

        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(VALID_CREATE_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "http://localhost/api/employees/11"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.employee.id").value(11))
                .andExpect(jsonPath("$.employee.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.username").value("alovelace"))
                .andExpect(jsonPath("$.temporaryPassword").value("Tmp-Pass-1234"));

        verify(employeeService).createEmployee(new EmployeeCreateRequestDTO(
                "Ada", "Lovelace", "ada@example.com", "600111111", LocalDate.of(2020, 1, 1), null, EmployeeRole.OFFICE_WORKER));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_CREATE")
    void rejectsInvalidCreateRequest() throws Exception {
        String body = """
                {"email": "not-an-email", "firstName": "  ", "lastName": "Lovelace",
                 "phoneNumber": "600111111", "position": "OFFICE_WORKER"}
                """;

        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.firstName").exists())
                .andExpect(jsonPath("$.errors.hireDate").exists());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = {"EMPLOYEE_CREATE", "EMPLOYEE_UPDATE"})
    void rejectsContractExpiringBeforeHireDate() throws Exception {
        String createBody = VALID_CREATE_BODY.replace("\"hireDate\"", "\"contractExpireDate\": \"2019-12-31\", \"hireDate\"");
        String updateBody = VALID_UPDATE_BODY.replace("\"hireDate\"", "\"contractExpireDate\": \"2020-02-01\", \"hireDate\"");

        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.contractExpireDateValid").exists());
        mvc.perform(put("/api/employees/5").contentType(MediaType.APPLICATION_JSON).content(updateBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.contractExpireDateValid").exists());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_CREATE")
    void rejectsTooLongFields() throws Exception {
        String body = VALID_CREATE_BODY.replace("\"600111111\"", "\"" + "1".repeat(21) + "\"");

        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phoneNumber").exists());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_CREATE")
    void rejectsMalformedJsonAndUnknownRole() throws Exception {
        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_CREATE_BODY.replace("OFFICE_WORKER", "CEO")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_CREATE")
    void returns409WhenUsernameCannotBeGenerated() throws Exception {
        when(employeeService.createEmployee(any(EmployeeCreateRequestDTO.class)))
                .thenThrow(new BusinessRuleViolationException("Cannot generate a unique username for this employee"));

        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(VALID_CREATE_BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Cannot generate a unique username for this employee"));
    }

    // ---------- PUT /api/employees/{id} ----------

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void updatesEmployee() throws Exception {
        when(employeeService.updateEmployee(eq(11), any(EmployeeUpdateRequestDTO.class))).thenReturn(employee(11));

        mvc.perform(put("/api/employees/11").contentType(MediaType.APPLICATION_JSON).content(VALID_UPDATE_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(11));

        verify(employeeService).updateEmployee(11, new EmployeeUpdateRequestDTO(
                "Grace", "Hopper", "600222222", LocalDate.of(2020, 2, 2), null, EmployeeRole.PRODUCTION_WORKER));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void rejectsInvalidUpdateRequest() throws Exception {
        mvc.perform(put("/api/employees/11").contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_UPDATE_BODY.replace("\"Grace\"", "\"\"")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.firstName").exists());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void returns404WhenUpdatingMissingEmployee() throws Exception {
        when(employeeService.updateEmployee(eq(99), any(EmployeeUpdateRequestDTO.class)))
                .thenThrow(new ResourceNotFoundException("Employee not found"));

        mvc.perform(put("/api/employees/99").contentType(MediaType.APPLICATION_JSON).content(VALID_UPDATE_BODY))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void returns409WhenDemotingLastOwner() throws Exception {
        when(employeeService.updateEmployee(eq(1), any(EmployeeUpdateRequestDTO.class)))
                .thenThrow(new BusinessRuleViolationException("Cannot demote the last owner"));

        mvc.perform(put("/api/employees/1").contentType(MediaType.APPLICATION_JSON).content(VALID_UPDATE_BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Cannot demote the last owner"));
    }

    // ---------- POST /api/employees/{id}/reset-password ----------

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void resetsPassword() throws Exception {
        when(currentUserIdResolver.resolveUserId(any())).thenReturn(Optional.of(1L));
        when(employeeService.resetPassword(11, 1))
                .thenReturn(new PasswordResetResponseDTO("alovelace", "Tmp-Pass-1234"));

        mvc.perform(post("/api/employees/11/reset-password"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.username").value("alovelace"))
                .andExpect(jsonPath("$.temporaryPassword").value("Tmp-Pass-1234"));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void returns409WhenResettingOwnPassword() throws Exception {
        when(currentUserIdResolver.resolveUserId(any())).thenReturn(Optional.of(1L));
        when(employeeService.resetPassword(11, 1))
                .thenThrow(new BusinessRuleViolationException("Use change password to change your own password"));

        mvc.perform(post("/api/employees/11/reset-password"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Use change password to change your own password"));
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_UPDATE")
    void returns404WhenResettingPasswordOfMissingEmployee() throws Exception {
        when(currentUserIdResolver.resolveUserId(any())).thenReturn(Optional.of(1L));
        when(employeeService.resetPassword(99, 1)).thenThrow(new ResourceNotFoundException("Employee not found"));

        mvc.perform(post("/api/employees/99/reset-password"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(authorities = {"EMPLOYEE_READ", "EMPLOYEE_CREATE"})
    void rejectsResetWithoutEmployeeUpdate() throws Exception {
        mvc.perform(post("/api/employees/11/reset-password"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(employeeService);
    }

    @Test
    void rejectsUnauthenticatedReset() throws Exception {
        mvc.perform(post("/api/employees/11/reset-password"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(employeeService);
    }

    // ---------- DELETE /api/employees/{id} ----------

    @Test
    @WithMockUser(authorities = "EMPLOYEE_DELETE")
    void deletesEmployee() throws Exception {
        mvc.perform(delete("/api/employees/11"))
                .andExpect(status().isNoContent());
        verify(employeeService).deleteEmployee(11);
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_DELETE")
    void returns404WhenDeletingMissingEmployee() throws Exception {
        doThrow(new ResourceNotFoundException("Employee not found")).when(employeeService).deleteEmployee(99);

        mvc.perform(delete("/api/employees/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(authorities = "EMPLOYEE_DELETE")
    void returns409WhenDeletingOwner() throws Exception {
        doThrow(new BusinessRuleViolationException("Owners cannot be deleted")).when(employeeService).deleteEmployee(1);

        mvc.perform(delete("/api/employees/1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Owners cannot be deleted"));
    }

    // ---------- Security ----------

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/api/employees")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/employees/11")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(VALID_CREATE_BODY))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/employees/11").contentType(MediaType.APPLICATION_JSON).content(VALID_UPDATE_BODY))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/employees/11")).andExpect(status().isUnauthorized());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser
    void readRequiresEmployeeReadPermission() throws Exception {
        mvc.perform(get("/api/employees")).andExpect(status().isForbidden());
        mvc.perform(get("/api/employees/11")).andExpect(status().isForbidden());
        verifyNoInteractions(employeeService);
    }

    /** OFFICE_WORKER has only EMPLOYEE_READ for this module. */
    @Test
    @WithMockUser(authorities = {"ROLE_OFFICE_WORKER", "EMPLOYEE_READ"})
    void readOnlyUserCannotModifyEmployees() throws Exception {
        mvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(VALID_CREATE_BODY))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/employees/11").contentType(MediaType.APPLICATION_JSON).content(VALID_UPDATE_BODY))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/employees/11")).andExpect(status().isForbidden());
        verifyNoInteractions(employeeService);
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void roleAloneWithoutPermissionIsNotEnough() throws Exception {
        mvc.perform(delete("/api/employees/11")).andExpect(status().isForbidden());
        verifyNoInteractions(employeeService);
    }

    // ---------- Fixtures ----------

    private static EmployeeResponseDTO employee(Integer id) {
        return new EmployeeResponseDTO(id, 7, "Ada", "Lovelace", "600111111",
                LocalDate.of(2020, 1, 1), EmployeeRole.OFFICE_WORKER, LocalDate.of(2021, 12, 31));
    }

    private static PageResponse<EmployeeResponseDTO> page(Pageable pageable, EmployeeResponseDTO... employees) {
        return PageResponse.from(new PageImpl<>(List.of(employees), pageable, employees.length));
    }
}
