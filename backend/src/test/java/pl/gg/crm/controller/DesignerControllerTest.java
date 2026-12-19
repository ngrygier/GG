package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.DesignerService;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Warstwa HTTP modułu projektantów z produkcyjną konfiguracją bezpieczeństwa. Serwis jest mockiem,
 * więc uprawnienia {@code @PreAuthorize} sprawdza osobno {@code DesignerServiceSecurityTest}.
 */
@WebMvcTest(controllers = DesignerController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class DesignerControllerTest {

    private static final String VALID_BODY = """
            {"firstName":"Anna","lastName":"Nowak","phoneNumber":"600 123 456","email":"anna@example.com"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private DesignerService designerService;

    // SecurityConfig wymaga UserDetailsService (logowanie), którego @WebMvcTest nie tworzy.
    @MockitoBean
    private UserDetailsService userDetailsService;

    // ---------- CRUD ----------

    @Test
    void createReturns201WithLocation() throws Exception {
        given(designerService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/designers").param("source", "form")
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "http://localhost/api/designers/1"))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.email").value("anna@example.com"));
    }

    @Test
    void createAcceptsCompanyNameOnly() throws Exception {
        given(designerService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/designers").contentType(MediaType.APPLICATION_JSON).content("""
                        {"companyName":"Studio AN","phoneNumber":"600123456","email":"biuro@example.com"}
                        """))
                .andExpect(status().isCreated());

        verify(designerService).create(
                new DesignerCreateRequestDTO(null, null, "Studio AN", "600123456", "biuro@example.com", null));
    }

    @Test
    void createRejectsBlankCompanyNameWithoutPerson() throws Exception {
        for (String blank : List.of(" ", "\\u0001", "\\u2003")) {
            mvc.perform(post("/api/designers").contentType(MediaType.APPLICATION_JSON).content(
                            "{\"companyName\":\"" + blank + "\",\"phoneNumber\":\"600123456\",\"email\":\"a@example.com\"}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.nameProvided").exists());
        }
        verifyNoInteractions(designerService);
    }

    @Test
    void createWithInvalidBodyReturns400AndDoesNotCallService() throws Exception {
        mvc.perform(post("/api/designers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Anna\",\"email\":\"nope\",\"phoneNumber\":\"abc\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.nameProvided").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.phoneNumber").exists());
        verifyNoInteractions(designerService);
    }

    @Test
    void getByIdReturnsDesigner() throws Exception {
        given(designerService.getById(1)).willReturn(response(1));

        mvc.perform(get("/api/designers/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Anna"))
                .andExpect(jsonPath("$.lastName").value("Nowak"))
                .andExpect(jsonPath("$.companyName").value("Studio AN"))
                .andExpect(jsonPath("$.displayName").value("Studio AN"))
                .andExpect(jsonPath("$.note").value("Notatka"));
    }

    @Test
    void getMissingDesignerReturns404() throws Exception {
        given(designerService.getById(9)).willThrow(new ResourceNotFoundException("Designer", 9));

        mvc.perform(get("/api/designers/9"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Designer with id 9 not found"));
    }

    @Test
    void nonNumericIdReturns400() throws Exception {
        mvc.perform(get("/api/designers/abc")).andExpect(status().isBadRequest());
        verifyNoInteractions(designerService);
    }

    @Test
    void updateReturns200() throws Exception {
        given(designerService.update(eq(1), any())).willReturn(response(1));

        mvc.perform(put("/api/designers/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void updateWithInvalidBodyReturns400() throws Exception {
        mvc.perform(put("/api/designers/1").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.nameProvided").exists());
        verifyNoInteractions(designerService);
    }

    @Test
    void updateOfMissingDesignerReturns404() throws Exception {
        given(designerService.update(eq(9), any())).willThrow(new ResourceNotFoundException("Designer", 9));

        mvc.perform(put("/api/designers/9").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/designers/1")).andExpect(status().isNoContent());
        verify(designerService).delete(1);
    }

    @Test
    void deleteDesignerWithCommissionsReturns409() throws Exception {
        willThrow(new BusinessRuleViolationException("has commissions")).given(designerService).delete(1);

        mvc.perform(delete("/api/designers/1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("has commissions"));
    }

    // ---------- Lista i filtrowanie ----------

    @Test
    void listWithoutFiltersReturnsAll() throws Exception {
        given(designerService.getAll(DesignerService.DEFAULT_SORT)).willReturn(List.of(response(1), response(2)));

        mvc.perform(get("/api/designers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        verify(designerService, never()).filter(any(), any(), any(), any(), any(), any());
    }

    @Test
    void newestDesignersAreFirstByDefault() throws Exception {
        mvc.perform(get("/api/designers")).andExpect(status().isOk());

        verify(designerService).getAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Test
    void listWithOnlyBlankFiltersReturnsAll() throws Exception {
        given(designerService.getAll(DesignerService.DEFAULT_SORT)).willReturn(List.of());

        mvc.perform(get("/api/designers").param("firstName", "").param("phoneNumber", " "))
                .andExpect(status().isOk());

        verify(designerService).getAll(DesignerService.DEFAULT_SORT);
        verify(designerService, never()).filter(any(), any(), any(), any(), any(), any());
    }

    @Test
    void listBindsAllFilters() throws Exception {
        given(designerService.filter(any(), any(), any(), any(), any(), any())).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers")
                        .param("firstName", "an").param("lastName", "now")
                        .param("companyName", "studio")
                        .param("email", "example").param("phoneNumber", "600 123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));

        verify(designerService).filter("an", "now", "studio", "example", "600 123", DesignerService.DEFAULT_SORT);
        verify(designerService, never()).getAll(any());
    }

    @Test
    void listSortsFromNewestOldestAndAlphabetically() throws Exception {
        mvc.perform(get("/api/designers").param("sort", "id,desc")).andExpect(status().isOk());
        verify(designerService).getAll(Sort.by(Sort.Direction.DESC, "id"));

        mvc.perform(get("/api/designers").param("sort", "id,asc")).andExpect(status().isOk());
        verify(designerService).getAll(Sort.by("id"));

        mvc.perform(get("/api/designers").param("sort", "lastName,asc")).andExpect(status().isOk());
        verify(designerService).getAll(DesignerService.NAME_SORT.and(Sort.by("id")));
    }

    @Test
    void nameSortUsesOneKeyForCompaniesAndPeople() throws Exception {
        mvc.perform(get("/api/designers").param("sort", "lastName,desc")).andExpect(status().isOk());

        verify(designerService).getAll(Sort.by(
                Sort.Order.desc("sortName"), Sort.Order.asc("id")));
    }

    @Test
    void filtersAndSearchAcceptSort() throws Exception {
        Sort newest = Sort.by(Sort.Direction.DESC, "id");

        mvc.perform(get("/api/designers").param("lastName", "now").param("sort", "id,desc"))
                .andExpect(status().isOk());
        verify(designerService).filter(null, "now", null, null, null, newest);

        mvc.perform(get("/api/designers/search").param("q", "now").param("sort", "id,desc"))
                .andExpect(status().isOk());
        verify(designerService).search("now", newest);
    }

    @Test
    void rejectsInvalidSort() throws Exception {
        mvc.perform(get("/api/designers").param("sort", "note")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/designers").param("sort", "id,up")).andExpect(status().isBadRequest());
        for (String sort : List.of("lastName,", ",asc", "lastName,asc,x", "LASTNAME", "companyName")) {
            mvc.perform(get("/api/designers").param("sort", sort)).andExpect(status().isBadRequest());
        }
        mvc.perform(get("/api/designers/search").param("q", "x").param("sort", "note"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(designerService);
    }

    @Test
    void listRejectsTooLongFilters() throws Exception {
        mvc.perform(get("/api/designers").param("lastName", "x".repeat(51)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.lastName").isNotEmpty());
        mvc.perform(get("/api/designers").param("companyName", "x".repeat(151)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.companyName").isNotEmpty());
        mvc.perform(get("/api/designers").param("phoneNumber", "1".repeat(21)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phoneNumber").isNotEmpty());
        verifyNoInteractions(designerService);
    }

    @Test
    void phoneFilterWithoutDigitsIsBadRequest() throws Exception {
        given(designerService.filter(any(), any(), any(), any(), any(), any()))
                .willThrow(new InvalidRequestException("phoneNumber must contain digits"));

        mvc.perform(get("/api/designers").param("phoneNumber", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("phoneNumber must contain digits"));
    }

    // ---------- Wyszukiwanie ----------

    @Test
    void searchPassesPhrase() throws Exception {
        given(designerService.search("kowal", DesignerService.DEFAULT_SORT)).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search").param("q", "kowal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void searchWithoutPhraseIsBadRequest() throws Exception {
        mvc.perform(get("/api/designers/search")).andExpect(status().isBadRequest());
        verifyNoInteractions(designerService);
    }

    @Test
    void blankSearchPhraseFromServiceIsBadRequest() throws Exception {
        given(designerService.search(anyString(), any())).willThrow(new InvalidRequestException("phrase must not be blank"));

        mvc.perform(get("/api/designers/search").param("q", "  "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("phrase must not be blank"));
    }

    @Test
    void searchByFirstName() throws Exception {
        given(designerService.searchByFirstName("an")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search/first-name").param("firstName", "an"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void searchByLastName() throws Exception {
        given(designerService.searchByLastName("now")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search/last-name").param("lastName", "now"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void searchByFullNameRequiresBothParts() throws Exception {
        given(designerService.searchByFullName("an", "now")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search/full-name").param("firstName", "an").param("lastName", "now"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
        mvc.perform(get("/api/designers/search/full-name").param("firstName", "an"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void searchByEmail() throws Exception {
        given(designerService.searchByEmail("example")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search/email").param("email", "example"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void searchByPhoneNumber() throws Exception {
        given(designerService.searchByPhoneNumber("600 123")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/search/phone-number").param("phoneNumber", "600 123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void searchRejectsTooLongPhrase() throws Exception {
        mvc.perform(get("/api/designers/search").param("q", "x".repeat(101)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.q").isNotEmpty());
        verifyNoInteractions(designerService);
    }

    // ---------- Prowizje ----------

    @Test
    void findByCommissionClient() throws Exception {
        given(designerService.findByCommissionClient(5)).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/by-commission-client/5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void findByCommissionClientWithNonNumericIdIsBadRequest() throws Exception {
        mvc.perform(get("/api/designers/by-commission-client/abc")).andExpect(status().isBadRequest());
        verifyNoInteractions(designerService);
    }

    @Test
    void findByCommissionStatus() throws Exception {
        given(designerService.findByCommissionStatus("PAID")).willReturn(List.of(response(1)));

        mvc.perform(get("/api/designers/by-commission-status").param("status", "PAID"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void findByCommissionStatusRequiresStatus() throws Exception {
        mvc.perform(get("/api/designers/by-commission-status")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/designers/by-commission-status").param("status", "x".repeat(31)))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(designerService);
    }

    // ---------- Bezpieczeństwo ----------

    @Test
    void anonymousRequestIsUnauthorized() throws Exception {
        mvc.perform(get("/api/designers").with(anonymous()))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(designerService);
    }

    private static DesignerResponseDTO response(int id) {
        return new DesignerResponseDTO(id, "Anna", "Nowak", "Studio AN", "Studio AN", "600123456", "anna@example.com", "Notatka");
    }
}
