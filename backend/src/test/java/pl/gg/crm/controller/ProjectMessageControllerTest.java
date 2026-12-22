package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectMessageAuthorDTO;
import pl.gg.crm.dto.project.ProjectMessageRequestDTO;
import pl.gg.crm.dto.project.ProjectMessageResponseDTO;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ProjectMessageService;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Warstwa HTTP czatu projektu. Uprawnienia sprawdza {@code ProjectMessageServiceTest}.
 */
@WebMvcTest(controllers = ProjectMessageController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class ProjectMessageControllerTest {

    private static final String URL = "/api/projects/3/messages";

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ProjectMessageService projectMessageService;

    @Test
    void returnsNewestMessagesFirst() throws Exception {
        when(projectMessageService.getMessages(3, PageRequest.of(1, 5, ProjectMessageService.DEFAULT_SORT)))
                .thenReturn(new PageResponse<>(List.of(message()), 1, 5, 6, 2, false, true, false, true));

        mvc.perform(get(URL).param("page", "1").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(7))
                .andExpect(jsonPath("$.content[0].content").value("Pomiar jutro o 9"))
                .andExpect(jsonPath("$.content[0].createdAt").value("2026-12-22T10:00:00Z"))
                .andExpect(jsonPath("$.content[0].author.lastName").value("Kowalski"));
    }

    @Test
    void returns400ForInvalidPageSize() throws Exception {
        mvc.perform(get(URL).param("size", "500")).andExpect(status().isBadRequest());
        verifyNoInteractions(projectMessageService);
    }

    @Test
    void sendsMessage() throws Exception {
        when(projectMessageService.sendMessage(3, new ProjectMessageRequestDTO("Pomiar jutro o 9")))
                .thenReturn(message());

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\": \"Pomiar jutro o 9\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    void rejectsBlankAndTooLongMessage() throws Exception {
        for (String content : List.of("  ", "x".repeat(2001))) {
            mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\": \"" + content + "\"}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.content").exists());
        }
        verifyNoInteractions(projectMessageService);
    }

    @Test
    void returns404WhenProjectMissing() throws Exception {
        when(projectMessageService.getMessages(eq(3), any())).thenThrow(new ResourceNotFoundException("Project", 3));

        mvc.perform(get(URL)).andExpect(status().isNotFound());
    }

    @Test
    @WithAnonymousUser
    void rejectsUnauthenticatedRequest() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
        verifyNoInteractions(projectMessageService);
    }

    private static ProjectMessageResponseDTO message() {
        return new ProjectMessageResponseDTO(7, "Pomiar jutro o 9", Instant.parse("2026-12-22T10:00:00Z"),
                new ProjectMessageAuthorDTO(2, "Jan", "Kowalski"));
    }
}
