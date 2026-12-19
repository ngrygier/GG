package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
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

    /** Pageable, który kontroler buduje bez parametrów {@code page}, {@code size} i {@code sort}. */
    private static final Pageable DEFAULT_PAGE = PageRequest.of(0, 10, ClientService.DEFAULT_SORT);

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
    void listReturnsFirstPageWithDefaultSort() throws Exception {
        given(filterClients()).willReturn(page(List.of(response(1)), DEFAULT_PAGE, 1));

        mvc.perform(get("/api/clients"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.content[0].designer.id").value(3))
                .andExpect(jsonPath("$.content[0].designer.lastName").value("Projektant"))
                .andExpect(jsonPath("$.content[0].activeSince").value("2026-12-01T08:00:00Z"))
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.first").value(true))
                .andExpect(jsonPath("$.last").value(true))
                .andExpect(jsonPath("$.hasNext").value(false))
                .andExpect(jsonPath("$.hasPrevious").value(false));

        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null,
                DEFAULT_PAGE);
    }

    @Test
    void listPassesPageSizeAndCustomSort() throws Exception {
        Pageable expected = PageRequest.of(2, 5, Sort.by(Sort.Direction.DESC, "lastName").and(Sort.by("id")));
        given(filterClients()).willReturn(page(List.of(response(11)), expected, 11));

        mvc.perform(get("/api/clients").param("page", "2").param("size", "5").param("sort", "lastName,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(11))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements").value(11))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.last").value(true))
                .andExpect(jsonPath("$.hasPrevious").value(true));

        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null,
                expected);
    }

    /** Trzy opcje sortowania z UI: A-Z, od najnowszych, od najstarszych - razem z filtrem i stroną. */
    @Test
    void listSupportsAlphabeticalNewestAndOldestSortWithFilters() throws Exception {
        given(filterClients()).willReturn(page(List.of(), DEFAULT_PAGE, 0));

        mvc.perform(get("/api/clients").param("type", "COMPANY").param("page", "1").param("sort", "sortName,asc"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/clients").param("sort", "createdAt,desc")).andExpect(status().isOk());
        mvc.perform(get("/api/clients").param("sort", "createdAt,asc")).andExpect(status().isOk());

        verify(clientService).filterClients(null, ClientType.COMPANY, null, null, null, null, null, null, null, null, null,
                PageRequest.of(1, 10, Sort.by(Sort.Direction.ASC, "sortName").and(Sort.by("id"))));
        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null,
                PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id"))));
        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null,
                PageRequest.of(0, 10, Sort.by(Sort.Direction.ASC, "createdAt").and(Sort.by("id"))));
    }

    @Test
    void listRejectsInvalidPaging() throws Exception {
        mvc.perform(get("/api/clients").param("page", "-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("page", "abc")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("size", "0")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("size", "101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients").param("sort", "phoneNumber"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Cannot sort by: phoneNumber"));
        mvc.perform(get("/api/clients").param("sort", "lastName,up")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients/search").param("q", "kow").param("sort", "addresses"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/clients/search").param("q", "kow").param("size", "1000"))
                .andExpect(status().isBadRequest());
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
        given(filterClients()).willReturn(page(List.of(), DEFAULT_PAGE, 0));

        mvc.perform(get("/api/clients")
                        .param("name", "kow").param("type", "COMPANY").param("active", "false").param("email", "acme")
                        .param("phone", "600-123").param("city", "Krak").param("street", "Dług")
                        .param("createdFrom", "2026-01-01").param("createdTo", "2026-12-31")
                        .param("q", "x").param("designerId", "3"))
                .andExpect(status().isOk());

        verify(clientService).filterClients("kow", ClientType.COMPANY, false, "acme", "600-123", "Krak", "Dług",
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), "x", 3, DEFAULT_PAGE);
    }

    /** Filtr kodu pocztowego został usunięty - parametr wysłany przez starszego klienta API jest pomijany. */
    @Test
    void removedPostalCodeFilterIsIgnored() throws Exception {
        given(filterClients()).willReturn(page(List.of(), DEFAULT_PAGE, 0));

        mvc.perform(get("/api/clients").param("postalCode", "30-")).andExpect(status().isOk());

        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, null, null,
                DEFAULT_PAGE);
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
        given(filterClients()).willReturn(page(List.of(), DEFAULT_PAGE, 0));

        mvc.perform(get("/api/clients")
                        .param("name", "kow").param("phone", "").param("city", "").param("type", "").param("createdFrom", ""))
                .andExpect(status().isOk());
        mvc.perform(get("/api/clients/search").param("q", "kow").param("phone", " "))
                .andExpect(status().isOk());

        verify(clientService).filterClients("kow", null, null, null, "", "", null, null, null, null, null, DEFAULT_PAGE);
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
        given(filterClients()).willReturn(page(List.of(response(1)), DEFAULT_PAGE, 1));

        mvc.perform(get("/api/clients/search").param("q", "kowalski kraków").param("type", "INDIVIDUAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.totalElements").value(1));

        verify(clientService).filterClients(null, ClientType.INDIVIDUAL, null, null, null, null, null,
                null, null, "kowalski kraków", null, DEFAULT_PAGE);
    }

    @Test
    void searchIsPagedAndSorted() throws Exception {
        Pageable expected = PageRequest.of(1, 20, Sort.by(Sort.Direction.ASC, "companyName").and(Sort.by("id")));
        given(filterClients()).willReturn(page(List.of(response(21), response(22)), expected, 42));

        mvc.perform(get("/api/clients/search").param("q", "acme")
                        .param("page", "1").param("size", "20").param("sort", "companyName"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(21))
                .andExpect(jsonPath("$.content[1].id").value(22))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(42))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.hasNext").value(true));

        verify(clientService).filterClients(null, null, null, null, null, null, null, null, null, "acme", null,
                expected);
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
    private PageResponse<ClientResponseDTO> filterClients() {
        return clientService.filterClients(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(),
                any());
    }

    private static PageResponse<ClientResponseDTO> page(List<ClientResponseDTO> content, Pageable pageable, long total) {
        return PageResponse.from(new PageImpl<>(content, pageable, total));
    }

    private static ClientResponseDTO response(int id) {
        return new ClientResponseDTO(id, ClientType.INDIVIDUAL, "Jan", "Kowalski", null, "Jan Kowalski",
                "jan@example.com", "600123456", true, Instant.parse("2026-11-28T10:00:00Z"),
                Instant.parse("2026-12-01T08:00:00Z"), List.of(),
                new ClientDesignerDTO(3, "Anna", "Projektant", null, "Anna Projektant"));
    }
}
