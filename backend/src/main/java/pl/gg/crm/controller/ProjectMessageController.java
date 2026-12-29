package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectMessageRequestDTO;
import pl.gg.crm.dto.project.ProjectMessageResponseDTO;
import pl.gg.crm.service.ProjectMessageService;

import java.util.Set;

/**
 * Czat projektu. Uprawnienia sprawdza {@link ProjectMessageService}.
 */
@RestController
@RequestMapping("/api/projects/{projectId}/messages")
@RequiredArgsConstructor
public class ProjectMessageController {

    private final ProjectMessageService projectMessageService;

    /** Najnowsze wiadomości pierwsze; starsze są na kolejnych stronach. */
    @GetMapping
    public PageResponse<ProjectMessageResponseDTO> getMessages(
            @PathVariable Integer projectId,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size
    ) {
        return projectMessageService.getMessages(projectId,
                PageRequests.of(page, size, null, ProjectMessageService.DEFAULT_SORT, Set.of()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectMessageResponseDTO sendMessage(
            @PathVariable Integer projectId,
            @Valid @RequestBody ProjectMessageRequestDTO request
    ) {
        return projectMessageService.sendMessage(projectId, request);
    }
}
