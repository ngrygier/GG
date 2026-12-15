package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.dto.client.ClientDesignerDTO;
import pl.gg.crm.dto.client.ClientResponseDTO;
import pl.gg.crm.dto.client.ClientStatusRequestDTO;
import pl.gg.crm.enums.ClientType;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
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
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.phoneNumber").exists())
                .andExpect(jsonPath("$.errors.nameProvided").exists());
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
    void listReturnsPlainListWithoutPaging() throws Exception {
        given(filterClients()).willReturn(List.of(response(1)));

        mvc.perform(get("/api/clients"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].designer.id").value(3))
                .andExpect(jsonPath("$[0].designer.lastName").value("Projektant"))
                .andExpect(jsonPath("$.length()").value(1));

        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null, null);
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
                .andExpect(jsonPath("$.errors.active").isNotEmpty());
        verifyNoInteractions(clientService);
    }

    @Test
    void patchStatusReturnsUpdatedClient() throws Exception {
        given(clientService.updateStatus(eq(1), any())).willReturn(response(1));

        mvc.perform(patch("/api/clients/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));

        ArgumentCaptor<ClientStatusRequestDTO> captor = ArgumentCaptor.forClass(ClientStatusRequestDTO.class);
        verify(clientService).updateStatus(eq(1), captor.capture());
        assertThat(captor.getValue().active()).isFalse();
    }

    @Test
    void patchStatusWithoutActiveReturns400() throws Exception {
        mvc.perform(patch("/api/clients/1/status").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.active").isNotEmpty());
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
        willThrow(new BusinessRuleViolationException("has offers")).given(clientService).delete(1);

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
        given(filterClients()).willReturn(List.of());

        mvc.perform(get("/api/clients")
                        .param("name", "kow").param("type", "COMPANY").param("active", "false").param("email", "acme")
                        .param("phone", "600-123").param("city", "Krak").param("street", "Dług")
                        .param("postalCode", "30-").param("createdFrom", "2026-01-01").param("createdTo", "2026-12-31")
                        .param("q", "x").param("designerId", "3"))
                .andExpect(status().isOk());

        verify(clientService).filterClients("kow", ClientType.COMPANY, false, "acme", "600-123", "Krak", "Dług", "30-",
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), "x", 3);
    }

    @Test
    void listRejectsInvalidFilters() throws Exception {
        mvc.perform(get("/api/clients").param("type", "ALIEN"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("createdFrom", "yesterday"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("phone", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").isNotEmpty());
        mvc.perform(get("/api/clients").param("name", "x".repeat(101)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").isNotEmpty());
        verifyNoInteractions(clientService);
    }

    @Test
    void emptyFiltersFromFormAreAccepted() throws Exception {
        given(filterClients()).willReturn(List.of());

        mvc.perform(get("/api/clients")
                        .param("name", "kow").param("phone", "").param("city", "").param("type", "").param("createdFrom", ""))
                .andExpect(status().isOk());
        mvc.perform(get("/api/clients/search").param("q", "kow").param("phone", " "))
                .andExpect(status().isOk());

        verify(clientService).filterClients("kow", null, null, null, "", "", null, null, null, null, null, null);
    }

    @Test
    void invalidDateRangeFromServiceIsBadRequest() throws Exception {
        given(filterClients()).willThrow(new InvalidRequestException("createdFrom must not be after createdTo"));

        mvc.perform(get("/api/clients").param("createdFrom", "2026-12-31").param("createdTo", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("createdFrom must not be after createdTo"));
    }

    @Test
    void searchPassesQueryTogetherWithFilters() throws Exception {
        given(filterClients()).willReturn(List.of(response(1)));

        mvc.perform(get("/api/clients/search").param("q", "kowalski kraków").param("type", "INDIVIDUAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));

        verify(clientService).filterClients(null, ClientType.INDIVIDUAL, null, null, null, null, null, null,
                null, null, "kowalski kraków", null);
    }

    @Test
    void searchRequiresQueryOfAtLeastTwoCharacters() throws Exception {
        mvc.perform(get("/api/clients/search")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients/search").param("q", "k"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.q").isNotEmpty());
        mvc.perform(get("/api/clients/search").param("q", "a "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.q").isNotEmpty());
        mvc.perform(get("/api/clients/search").param("q", "   "))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(clientService);
    }

    /** Dowolne wywołanie filterClients - do stubowania. */
    private List<ClientResponseDTO> filterClients() {
        return clientService.filterClients(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    private static ClientResponseDTO response(int id) {
        return new ClientResponseDTO(id, ClientType.INDIVIDUAL, "Jan", "Kowalski", null, "Jan Kowalski",
                "jan@example.com", "600123456", true, Instant.parse("2026-11-28T10:00:00Z"), List.of(),
                new ClientDesignerDTO(3, "Anna", "Projektant"));
    }
}
