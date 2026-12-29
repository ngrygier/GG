package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.contract.ContractFromOfferRequestDTO;
import pl.gg.crm.dto.contract.ContractRequestDTO;
import pl.gg.crm.dto.contract.ContractResponseDTO;
import pl.gg.crm.dto.contract.ContractStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectCreateRequestDTO;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.enums.ContractStatus;
import pl.gg.crm.enums.ProjectStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ContractService;
import pl.gg.crm.service.ProjectService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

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

@WebMvcTest(controllers = ContractController.class)
@Import(SecurityTestConfig.class)
class ContractControllerTest {

    private static final String VALID_BODY = """
            {"clientId": 5, "contractNumber": "UM/1", "contractValue": 1000.00, "status": "DRAFT"}
            """;
    private static final ContractRequestDTO REQUEST = new ContractRequestDTO(5, null, "UM/1", null,
            new BigDecimal("1000.00"), ContractStatus.DRAFT);

    private static final String PROJECT_BODY = """
            {"projectName": "Blat", "installationStreet": "Polna", "installationBuildingNumber": "1",
             "installationPostalCode": "00-001", "installationCity": "Warszawa"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ContractService contractService;

    @MockitoBean
    private ProjectService projectService;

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

    @Test
    @WithMockUser(authorities = "CONTRACT_CREATE")
    void createsContract() throws Exception {
        when(contractService.createContract(REQUEST)).thenReturn(contract());

        mvc.perform(post("/api/contracts").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/contracts/1"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_CREATE")
    void createsContractFromOffer() throws Exception {
        when(contractService.createContractFromOffer(3, new ContractFromOfferRequestDTO("UM/1"))).thenReturn(contract());

        mvc.perform(post("/api/contracts/from-offer/3").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contractNumber\": \"UM/1\"}"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/contracts/1"))
                .andExpect(jsonPath("$.offerId").value(3));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_CREATE")
    void rejectsContractFromOfferWithoutNumber() throws Exception {
        mvc.perform(post("/api/contracts/from-offer/3").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.contractNumber").exists());
        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_CREATE")
    void rejectsInvalidBody() throws Exception {
        mvc.perform(post("/api/contracts").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contractNumber\": \" \", \"contractValue\": 1.999}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.clientId").exists())
                .andExpect(jsonPath("$.errors.contractNumber").exists())
                .andExpect(jsonPath("$.errors.contractValue").exists())
                .andExpect(jsonPath("$.errors.status").exists());
        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_UPDATE")
    void updatesContractAndStatus() throws Exception {
        when(contractService.updateContract(1, REQUEST)).thenReturn(contract());
        when(contractService.updateContractStatus(1,
                new ContractStatusRequestDTO(ContractStatus.SIGNED, LocalDate.of(2026, 12, 1)))).thenReturn(contract());

        mvc.perform(put("/api/contracts/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/contracts/1/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"SIGNED\", \"signedDate\": \"2026-12-01\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SIGNED"));
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_UPDATE")
    void rejectsMissingOrUnknownStatus() throws Exception {
        for (String body : List.of("{}", "{\"status\": \"NEW\"}")) {
            mvc.perform(patch("/api/contracts/1/status").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_DELETE")
    void deletesContractUnlessSigned() throws Exception {
        mvc.perform(delete("/api/contracts/1")).andExpect(status().isNoContent());
        verify(contractService).deleteContract(1);

        doThrow(new BusinessRuleViolationException("Signed contract cannot be deleted"))
                .when(contractService).deleteContract(2);
        mvc.perform(delete("/api/contracts/2")).andExpect(status().isConflict());
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void rejectsChangesWithReadOnlyAccess() throws Exception {
        mvc.perform(post("/api/contracts").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/contracts/from-offer/3").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contractNumber\": \"UM/1\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/contracts/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/contracts/1/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"SENT\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/contracts/1")).andExpect(status().isForbidden());
        verifyNoInteractions(contractService);
    }

    // ---------- Project ----------

    @Test
    @WithMockUser(authorities = "PROJECT_CREATE")
    void createsProjectFromContract() throws Exception {
        when(projectService.createFromContract(1, new ProjectCreateRequestDTO("Blat", null, null, null,
                "Polna", "1", null, "00-001", "Warszawa")))
                .thenReturn(new ProjectResponseDTO(8, 5, 3, "Blat", null, ProjectStatus.PENDING, null, null,
                        "Polna", "1", null, "00-001", "Warszawa"));

        mvc.perform(post("/api/contracts/1/project").contentType(MediaType.APPLICATION_JSON).content(PROJECT_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/projects/8"))
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_CREATE")
    void returns400ForProjectWithoutRequiredFields() throws Exception {
        mvc.perform(post("/api/contracts/1/project").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = {"CONTRACT_READ", "CONTRACT_CREATE", "CONTRACT_UPDATE", "PROJECT_READ"})
    void rejectsCreatingProjectWithoutProjectCreate() throws Exception {
        mvc.perform(post("/api/contracts/1/project").contentType(MediaType.APPLICATION_JSON).content(PROJECT_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(projectService);
    }

    private static ContractResponseDTO contract() {
        return new ContractResponseDTO(1, 5, 3, null, "UM/1", LocalDate.of(2026, 12, 1),
                new BigDecimal("1000.00"), ContractStatus.SIGNED);
    }
}
