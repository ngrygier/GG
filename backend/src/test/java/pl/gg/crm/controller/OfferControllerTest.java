package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.offer.OfferRequestDTO;
import pl.gg.crm.dto.offer.OfferResponseDTO;
import pl.gg.crm.dto.offer.OfferStatusRequestDTO;
import pl.gg.crm.enums.OfferStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.GlobalExceptionHandler;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.OfferService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = OfferController.class)
@Import({SecurityTestConfig.class, GlobalExceptionHandler.class})
class OfferControllerTest {

    private static final String VALID_BODY = """
            {"clientId": 5, "offerNumber": "OF/1", "offerDate": "2026-11-01", "validUntil": "2026-12-01",
             "totalAmount": 1000.00, "status": "DRAFT", "description": "granit"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private OfferService offerService;

    // ---------- List ----------

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returnsPageOfOffersWithDefaultParameters() throws Exception {
        when(offerService.filterOffers(null, null, null, null, null, null, null, null,
                PageRequest.of(0, 10, OfferService.DEFAULT_SORT)))
                .thenReturn(new PageResponse<>(List.of(offer(1)), 0, 10, 1, 1, true, true, false, false));

        mvc.perform(get("/api/offers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].offerNumber").value("OF/1"))
                .andExpect(jsonPath("$.content[0].contractId").value(12))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void passesFiltersAndPaginationParameters() throws Exception {
        Pageable pageable = PageRequest.of(2, 5, Sort.by(Sort.Direction.DESC, "totalAmount").and(Sort.by("id")));
        when(offerService.filterOffers("kowalski OF/1", 5, OfferStatus.SENT, 7,
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 30),
                new BigDecimal("100.50"), new BigDecimal("5000"), pageable))
                .thenReturn(new PageResponse<>(List.of(), 2, 5, 0, 0, false, true, false, true));

        mvc.perform(get("/api/offers")
                        .param("q", "kowalski OF/1")
                        .param("clientId", "5")
                        .param("status", "SENT")
                        .param("createdById", "7")
                        .param("offerDateFrom", "2026-01-01")
                        .param("offerDateTo", "2026-06-30")
                        .param("amountFrom", "100.50")
                        .param("amountTo", "5000")
                        .param("page", "2")
                        .param("size", "5")
                        .param("sort", "totalAmount,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(5));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns400ForUnknownStatus() throws Exception {
        mvc.perform(get("/api/offers").param("status", "WHATEVER"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns400ForInvalidDateOrAmount() throws Exception {
        mvc.perform(get("/api/offers").param("offerDateFrom", "01.01.2026"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/offers").param("amountFrom", "abc"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns400ForTooLongQuery() throws Exception {
        mvc.perform(get("/api/offers").param("q", "a".repeat(101)))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns400ForInvalidPagination() throws Exception {
        mvc.perform(get("/api/offers").param("sort", "description"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Cannot sort by: description"));
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns400WhenRangeIsReversed() throws Exception {
        when(offerService.filterOffers(any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new InvalidRequestException("offerDateFrom must not be after offerDateTo"));

        mvc.perform(get("/api/offers").param("offerDateFrom", "2026-06-01").param("offerDateTo", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("offerDateFrom must not be after offerDateTo"));
    }

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void rejectsListWithoutOfferRead() throws Exception {
        mvc.perform(get("/api/offers"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(offerService);
    }

    @Test
    void rejectsUnauthenticatedRequest() throws Exception {
        mvc.perform(get("/api/offers"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(offerService);
    }

    // ---------- Get ----------

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returnsOfferDetails() throws Exception {
        when(offerService.getOfferById(1)).thenReturn(offer(1));

        mvc.perform(get("/api/offers/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.createdById").value(7));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returns404WhenOfferMissing() throws Exception {
        when(offerService.getOfferById(99)).thenThrow(new ResourceNotFoundException("Offer", 99));

        mvc.perform(get("/api/offers/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Offer with id 99 not found"));
    }

    // ---------- Create ----------

    @Test
    @WithMockUser(authorities = "OFFER_CREATE")
    void createsOffer() throws Exception {
        when(offerService.createOffer(any(OfferRequestDTO.class), any())).thenReturn(offer(1));

        mvc.perform(post("/api/offers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/offers/1"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser(authorities = "OFFER_CREATE")
    void rejectsInvalidBody() throws Exception {
        mvc.perform(post("/api/offers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"offerNumber": "", "totalAmount": 1.999}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.offerNumber").exists())
                .andExpect(jsonPath("$.errors.clientId").exists())
                .andExpect(jsonPath("$.errors.totalAmount").exists())
                .andExpect(jsonPath("$.errors.status").exists());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_CREATE")
    void rejectsUnknownStatus() throws Exception {
        mvc.perform(post("/api/offers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY.replace("\"DRAFT\"", "\"WHATEVER\"")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_CREATE")
    void returns409ForTakenNumber() throws Exception {
        when(offerService.createOffer(any(OfferRequestDTO.class), any()))
                .thenThrow(new BusinessRuleViolationException("Offer with this number already exists"));

        mvc.perform(post("/api/offers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Offer with this number already exists"));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void rejectsCreateWithoutOfferCreate() throws Exception {
        mvc.perform(post("/api/offers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(offerService);
    }

    // ---------- Update ----------

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void updatesOffer() throws Exception {
        when(offerService.updateOffer(eq(1), any(OfferRequestDTO.class))).thenReturn(offer(1));

        mvc.perform(put("/api/offers/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void rejectsUpdateWithoutOfferUpdate() throws Exception {
        mvc.perform(put("/api/offers/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(offerService);
    }

    // ---------- Status ----------

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void updatesOfferStatus() throws Exception {
        when(offerService.updateOfferStatus(1, new OfferStatusRequestDTO(OfferStatus.ACCEPTED))).thenReturn(offer(1));

        mvc.perform(patch("/api/offers/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void rejectsMissingOrUnknownStatus() throws Exception {
        for (String body : List.of("{}", "{\"status\": \"NEW\"}")) {
            mvc.perform(patch("/api/offers/1/status")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void rejectsStatusUpdateWithoutOfferUpdate() throws Exception {
        mvc.perform(patch("/api/offers/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(offerService);
    }

    // ---------- Delete ----------

    @Test
    @WithMockUser(roles = "OWNER")
    void ownerDeletesOffer() throws Exception {
        mvc.perform(delete("/api/offers/1"))
                .andExpect(status().isNoContent());
        verify(offerService).deleteOffer(1);
    }

    @Test
    @WithMockUser(authorities = {"OFFER_READ", "OFFER_CREATE", "OFFER_UPDATE"})
    void rejectsDeleteByNonOwner() throws Exception {
        mvc.perform(delete("/api/offers/1"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(offerService);
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void returns409WhenOfferLinkedToProject() throws Exception {
        doThrow(new BusinessRuleViolationException("Offer is linked to a project and cannot be deleted"))
                .when(offerService).deleteOffer(1);

        mvc.perform(delete("/api/offers/1"))
                .andExpect(status().isConflict());
    }

    private static OfferResponseDTO offer(Integer id) {
        return new OfferResponseDTO(id, 5, 7, "OF/1", LocalDate.of(2026, 11, 1), LocalDate.of(2026, 12, 1),
                new BigDecimal("1000.00"), "DRAFT", "granit", 12);
    }
}
