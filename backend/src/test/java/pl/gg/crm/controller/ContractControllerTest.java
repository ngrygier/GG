package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ContractService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ContractController.class)
@Import(SecurityTestConfig.class)
class ContractControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ContractService contractService;

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void returnsNewestContractsByDefault() throws Exception {
        when(contractService.getContracts(PageRequest.of(0, 10, ContractService.DEFAULT_SORT)))
                .thenReturn(new PageResponse<>(List.of(contract()), 0, 10, 1, 1, true, true, false, false));

        mvc.perform(get("/api/contracts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].contractNumber").value("UM/1"))
                .andExpect(jsonPath("$.content[0].status").value("SIGNED"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void passesPaginationAndSort() throws Exception {
        when(contractService.getContracts(
                PageRequest.of(1, 5, Sort.by(Sort.Direction.DESC, "contractValue").and(Sort.by("id")))))
                .thenReturn(new PageResponse<>(List.of(), 1, 5, 0, 0, false, true, false, true));

        mvc.perform(get("/api/contracts").param("page", "1").param("size", "5").param("sort", "contractValue,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void returns400ForUnknownSortField() throws Exception {
        mvc.perform(get("/api/contracts").param("sort", "documentPath")).andExpect(status().isBadRequest());
        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void returnsContractDetails() throws Exception {
        when(contractService.getContractById(1)).thenReturn(contract());

        mvc.perform(get("/api/contracts/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clientId").value(5))
                .andExpect(jsonPath("$.signedDate").value("2026-12-01"));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void returns404WhenContractMissing() throws Exception {
        when(contractService.getContractById(99)).thenThrow(new ResourceNotFoundException("Contract", 99));

        mvc.perform(get("/api/contracts/99")).andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void rejectsRequestWithoutContractRead() throws Exception {
        mvc.perform(get("/api/contracts")).andExpect(status().isForbidden());
        mvc.perform(get("/api/contracts/1")).andExpect(status().isForbidden());
        verifyNoInteractions(contractService);
    }

    @Test
    void rejectsUnauthenticatedRequest() throws Exception {
        mvc.perform(get("/api/contracts")).andExpect(status().isUnauthorized());
        verifyNoInteractions(contractService);
    }

    private static ContractResponseDTO contract() {
        return new ContractResponseDTO(1, 5, 3, null, "UM/1", LocalDate.of(2026, 12, 1),
                new BigDecimal("1000.00"), ContractStatus.SIGNED);
    }
}
