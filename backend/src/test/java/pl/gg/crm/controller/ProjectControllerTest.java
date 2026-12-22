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
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.dto.project.ProjectStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectUpdateRequestDTO;
import pl.gg.crm.enums.ProjectStatus;
import pl.gg.crm.exception.GlobalExceptionHandler;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ProjectService;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ProjectController.class)
@Import({SecurityTestConfig.class, GlobalExceptionHandler.class})
class ProjectControllerTest {

    private static final String VALID_UPDATE_BODY = """
            {"clientId": 5, "projectName": "Nagrobek", "description": "granit", "status": "IN_PRODUCTION",
             "startDate": "2026-01-01", "endDate": "2026-02-01",
             "installationStreet": "Lipowa", "installationBuildingNumber": "2",
             "installationPostalCode": "00-002", "installationCity": "Kraków"}
            """;

    private static final String VALID_STATUS_BODY = """
            {"status": "COMPLETED", "endDate": "2026-03-01"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ProjectService projectService;

    // ---------- List ----------

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returnsPageOfProjectsWithDefaultParameters() throws Exception {
        when(projectService.filterProjects(null, null, null, null, null, null,
                PageRequest.of(0, 10, ProjectService.DEFAULT_SORT)))
                .thenReturn(new PageResponse<>(List.of(project(3)), 0, 10, 1, 1, true, true, false, false));

        mvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(3))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.hasNext").value(false));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void passesFiltersAndPaginationParameters() throws Exception {
        Pageable pageable = PageRequest.of(2, 5, Sort.by(Sort.Direction.DESC, "projectName").and(Sort.by("id")));
        when(projectService.filterProjects("kowalski blat", 5, ProjectStatus.IN_PRODUCTION, "krak",
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 30), pageable))
                .thenReturn(new PageResponse<>(List.of(), 2, 5, 0, 0, false, true, false, true));

        mvc.perform(get("/api/projects")
                        .param("q", "kowalski blat")
                        .param("clientId", "5")
                        .param("status", "IN_PRODUCTION")
                        .param("city", "krak")
                        .param("endDateFrom", "2026-01-01")
                        .param("endDateTo", "2026-06-30")
                        .param("page", "2")
                        .param("size", "5")
                        .param("sort", "projectName,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(5));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns400ForInvalidPaginationParameters() throws Exception {
        mvc.perform(get("/api/projects").param("size", "500"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Size must be between 1 and 100"));
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns400ForUnknownStatusFilter() throws Exception {
        mvc.perform(get("/api/projects").param("status", "WHATEVER"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns400ForInvalidDate() throws Exception {
        mvc.perform(get("/api/projects").param("endDateFrom", "01.01.2026"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns400ForTooLongQuery() throws Exception {
        mvc.perform(get("/api/projects").param("q", "a".repeat(101)))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns400WhenEndDateRangeIsReversed() throws Exception {
        when(projectService.filterProjects(any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new InvalidRequestException("endDateFrom must not be after endDateTo"));

        mvc.perform(get("/api/projects").param("endDateFrom", "2026-06-01").param("endDateTo", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("endDateFrom must not be after endDateTo"));
    }

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void rejectsListWithoutProjectRead() throws Exception {
        mvc.perform(get("/api/projects"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(projectService);
    }

    // ---------- Get ----------

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returnsProjectDetails() throws Exception {
        when(projectService.getProjectById(3)).thenReturn(project(3));

        mvc.perform(get("/api/projects/3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(3))
                .andExpect(jsonPath("$.clientId").value(5))
                .andExpect(jsonPath("$.projectName").value("Nagrobek"))
                .andExpect(jsonPath("$.status").value("IN_PRODUCTION"))
                .andExpect(jsonPath("$.endDate").value("2026-02-01"));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void returns404WhenProjectMissing() throws Exception {
        when(projectService.getProjectById(99)).thenThrow(new ResourceNotFoundException("Project", 99));

        mvc.perform(get("/api/projects/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Project with id 99 not found"));
    }

    @Test
    void rejectsUnauthenticatedRequest() throws Exception {
        mvc.perform(get("/api/projects/3"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void rejectsGetWithoutProjectRead() throws Exception {
        mvc.perform(get("/api/projects/3"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(projectService);
    }

    // ---------- Update ----------

    @Test
    @WithMockUser(authorities = "PROJECT_UPDATE")
    void updatesProject() throws Exception {
        when(projectService.updateProject(eq(3), any(ProjectUpdateRequestDTO.class))).thenReturn(project(3));

        mvc.perform(put("/api/projects/3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_UPDATE_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(3));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_UPDATE")
    void rejectsInvalidUpdateBody() throws Exception {
        mvc.perform(put("/api/projects/3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"projectName\": \"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.projectName").exists())
                .andExpect(jsonPath("$.errors.clientId").exists());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void rejectsUpdateWithoutProjectUpdate() throws Exception {
        mvc.perform(put("/api/projects/3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_UPDATE_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(projectService);
    }

    // ---------- Status ----------

    @Test
    @WithMockUser(authorities = "PROJECT_UPDATE")
    void updatesStatus() throws Exception {
        when(projectService.updateStatus(eq(3), any(ProjectStatusRequestDTO.class))).thenReturn(project(3));

        mvc.perform(patch("/api/projects/3/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_STATUS_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(3));
    }

    @Test
    @WithMockUser(authorities = "PROJECT_UPDATE")
    void rejectsMissingStatus() throws Exception {
        mvc.perform(patch("/api/projects/3/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.status").exists());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_UPDATE")
    void rejectsUnknownStatus() throws Exception {
        mvc.perform(patch("/api/projects/3/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"DONE\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(projectService);
    }

    @Test
    @WithMockUser(authorities = "PROJECT_READ")
    void rejectsStatusChangeWithoutProjectUpdate() throws Exception {
        mvc.perform(patch("/api/projects/3/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_STATUS_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(projectService);
    }

    private static ProjectResponseDTO project(Integer id) {
        return new ProjectResponseDTO(id, 5, null, "Nagrobek", "granit", ProjectStatus.IN_PRODUCTION,
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 2, 1),
                "Lipowa", "2", null, "00-002", "Kraków");
    }
}
