package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.dto.project.ProjectStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectUpdateRequestDTO;
import pl.gg.crm.exception.GlobalExceptionHandler;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ProjectService;

import java.time.LocalDate;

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
            {"clientId": 5, "projectName": "Nagrobek", "description": "granit", "status": "IN_PROGRESS",
             "startDate": "2026-01-01", "endDate": "2026-02-01",
             "installationStreet": "Lipowa", "installationBuildingNumber": "2",
             "installationPostalCode": "00-002", "installationCity": "Kraków"}
            """;

    private static final String VALID_STATUS_BODY = """
            {"status": "DONE", "endDate": "2026-03-01"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ProjectService projectService;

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
    void rejectsBlankStatus() throws Exception {
        mvc.perform(patch("/api/projects/3/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.status").exists());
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
        return new ProjectResponseDTO(id, 5, null, "Nagrobek", "granit", "IN_PROGRESS",
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 2, 1),
                "Lipowa", "2", null, "00-002", "Kraków");
    }
}
