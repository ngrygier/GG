package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.dto.PageResponse;
import pl.gg.crm.dto.client.ClientFilter;
import pl.gg.crm.dto.client.ClientResponse;
import pl.gg.crm.dto.client.ClientStatusRequest;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.exception.ResourceConflictException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ClientService;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Warstwa HTTP modułu klientów z produkcyjną konfiguracją bezpieczeństwa. Serwis jest mockiem,
 * więc uprawnienia {@code @PreAuthorize} sprawdza osobno {@code ClientServiceSecurityTest}.
 */
@WebMvcTest(controllers = ClientController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class ClientControllerTest {

    private static final String VALID_BODY = """
            {"firstName":"Jan","lastName":"Kowalski","email":"jan@example.com","phoneNumber":"600 123 456",
             "addresses":[{"street":"Długa","buildingNumber":"5","postalCode":"00-001","city":"Kraków"}]}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ClientService clientService;

    // SecurityConfig wymaga UserDetailsService (logowanie), którego @WebMvcTest nie tworzy.
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void createReturns201WithLocation() throws Exception {
        given(clientService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/clients").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/clients/1")))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.type").value("INDIVIDUAL"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void locationDoesNotCopyRequestQueryString() throws Exception {
        given(clientService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/clients").param("source", "form").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "http://localhost/api/clients/1"));
    }

    @Test
    void createWithInvalidBodyReturns400AndDoesNotCallService() throws Exception {
        mvc.perform(post("/api/clients").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Jan\",\"email\":\"nope\",\"phoneNumber\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[?(@.field == 'email')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field == 'phoneNumber')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field == 'nameProvided')]").exists());
        verifyNoInteractions(clientService);
    }

    @Test
    void getMissingClientReturns404() throws Exception {
        given(clientService.getById(9)).willThrow(new ResourceNotFoundException("Client", 9));

        mvc.perform(get("/api/clients/9"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Client with id 9 not found"));
    }

    @Test
    void nonNumericIdReturns400() throws Exception {
        mvc.perform(get("/api/clients/abc")).andExpect(status().isBadRequest());
    }

    @Test
    void listUsesDefaultSortWithIdTieBreaker() throws Exception {
        given(clientService.find(any(), any())).willReturn(new PageResponse<>(List.of(response(1)), 0, 20, 1, 1));

        mvc.perform(get("/api/clients"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.totalElements").value(1));

        Pageable pageable = capturePageable();
        assertThat(pageable.getPageSize()).isEqualTo(20);
        assertThat(pageable.getSort()).containsExactly(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
    }

    @Test
    void listClampsPageSize() throws Exception {
        given(clientService.find(any(), any())).willReturn(new PageResponse<>(List.of(), 0, 100, 0, 0));

        mvc.perform(get("/api/clients").param("size", "500").param("sort", "lastName,asc"))
                .andExpect(status().isOk());

        Pageable pageable = capturePageable();
        assertThat(pageable.getPageSize()).isEqualTo(ClientController.MAX_PAGE_SIZE);
        assertThat(pageable.getSort()).containsExactly(Sort.Order.asc("lastName"), Sort.Order.asc("id"));
    }

    @Test
    void listRejectsUnsupportedSortProperty() throws Exception {
        mvc.perform(get("/api/clients").param("sort", "addresses"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(clientService);
    }

    @Test
    void listRejectsTooLargePageNumber() throws Exception {
        mvc.perform(get("/api/clients").param("page", "99999999").param("size", "100"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Page number 99999999 is too large"));
        verifyNoInteractions(clientService);
    }

    @Test
    void updateReturns200() throws Exception {
        given(clientService.update(eq(1), any())).willReturn(response(1));

        mvc.perform(put("/api/clients/1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"companyName\":\"ACME\",\"email\":\"a@acme.pl\",\"phoneNumber\":\"600123456\",\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void updateWithoutActiveReturns400() throws Exception {
        mvc.perform(put("/api/clients/1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"companyName\":\"ACME\",\"email\":\"a@acme.pl\",\"phoneNumber\":\"600123456\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("active"));
        verifyNoInteractions(clientService);
    }

    @Test
    void patchStatusReturnsUpdatedClient() throws Exception {
        given(clientService.updateStatus(eq(1), any())).willReturn(response(1));

        mvc.perform(patch("/api/clients/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));

        ArgumentCaptor<ClientStatusRequest> captor = ArgumentCaptor.forClass(ClientStatusRequest.class);
        verify(clientService).updateStatus(eq(1), captor.capture());
        assertThat(captor.getValue().active()).isFalse();
    }

    @Test
    void patchStatusWithoutActiveReturns400() throws Exception {
        mvc.perform(patch("/api/clients/1/status").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("active"));
        verifyNoInteractions(clientService);
    }

    @Test
    void patchStatusOfMissingClientReturns404() throws Exception {
        given(clientService.updateStatus(eq(9), any())).willThrow(new ResourceNotFoundException("Client", 9));

        mvc.perform(patch("/api/clients/9/status").contentType(MediaType.APPLICATION_JSON).content("{\"active\":true}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/clients/1")).andExpect(status().isNoContent());
        verify(clientService).delete(1);
    }

    @Test
    void deleteWithRelatedDataReturns409() throws Exception {
        willThrow(new ResourceConflictException("has offers")).given(clientService).delete(1);

        mvc.perform(delete("/api/clients/1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("has offers"));
    }

    @Test
    void anonymousRequestIsUnauthorized() throws Exception {
        mvc.perform(get("/api/clients").with(anonymous()))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(clientService);
    }

    @Test
    void listBindsAllFilters() throws Exception {
        given(clientService.find(any(), any())).willReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

        mvc.perform(get("/api/clients")
                        .param("name", "kow").param("type", "COMPANY").param("active", "false").param("email", "acme")
                        .param("phone", "600-123").param("city", "Krak").param("street", "Dług")
                        .param("postalCode", "30-").param("createdFrom", "2026-01-01").param("createdTo", "2026-12-31"))
                .andExpect(status().isOk());

        ArgumentCaptor<ClientFilter> captor = ArgumentCaptor.forClass(ClientFilter.class);
        verify(clientService).find(captor.capture(), any());
        assertThat(captor.getValue()).isEqualTo(new ClientFilter("kow", ClientType.COMPANY, false, "acme", "600-123",
                "Krak", "Dług", "30-", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), null));
    }

    @Test
    void listRejectsInvalidFilters() throws Exception {
        mvc.perform(get("/api/clients").param("createdFrom", "2026-12-31").param("createdTo", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("dateRangeValid"));
        mvc.perform(get("/api/clients").param("type", "ALIEN"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("createdFrom", "yesterday"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(clientService);
    }

    @Test
    void listRejectsOutOfRangeFilterValuesWith400() throws Exception {
        mvc.perform(get("/api/clients").param("createdTo", "+999999999-12-31"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("dateRangeSupported"));
        mvc.perform(get("/api/clients").param("createdFrom", "1800-01-01"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("phone", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("phone"));
        verifyNoInteractions(clientService);
    }

    @Test
    void searchPassesQueryTogetherWithFilters() throws Exception {
        given(clientService.find(any(), any())).willReturn(new PageResponse<>(List.of(response(1)), 0, 20, 1, 1));

        mvc.perform(get("/api/clients/search").param("q", "kowalski kraków").param("type", "INDIVIDUAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1));

        ArgumentCaptor<ClientFilter> captor = ArgumentCaptor.forClass(ClientFilter.class);
        verify(clientService).find(captor.capture(), any());
        assertThat(captor.getValue().q()).isEqualTo("kowalski kraków");
        assertThat(captor.getValue().type()).isEqualTo(ClientType.INDIVIDUAL);
    }

    @Test
    void searchRequiresQueryOfAtLeastTwoCharacters() throws Exception {
        mvc.perform(get("/api/clients/search")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients/search").param("q", "k"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("q"));
        mvc.perform(get("/api/clients/search").param("q", "a "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("q"));
        mvc.perform(get("/api/clients/search").param("q", "   "))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(clientService);
    }

    private Pageable capturePageable() {
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(clientService).find(any(), captor.capture());
        return captor.getValue();
    }

    private static ClientResponse response(int id) {
        return new ClientResponse(id, ClientType.INDIVIDUAL, "Jan", "Kowalski", null, "Jan Kowalski",
                "jan@example.com", "600123456", true, Instant.parse("2026-11-28T10:00:00Z"), List.of());
    }
}
