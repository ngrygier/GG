package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectResponseDTO;
import pl.gg.crm.dto.project.ProjectStatusRequestDTO;
import pl.gg.crm.dto.project.ProjectUpdateRequestDTO;
import pl.gg.crm.enums.ProjectStatus;
import pl.gg.crm.service.ProjectService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;

    /**
     * Lista z opcjonalnymi filtrami łączonymi AND (WF15), np.
     * {@code ?q=kowalski blat&clientId=5&status=IN_PRODUCTION&city=krak&endDateFrom=2026-01-01&endDateTo=2026-06-30}.
     * {@code q} - wyszukiwanie po nazwie, opisie, adresie montażu i nazwie klienta, {@code city} - fragment,
     * daty {@code yyyy-MM-dd} włącznie.
     */
    @GetMapping
    @PreAuthorize("hasAuthority('PROJECT_READ')")
    public PageResponse<ProjectResponseDTO> getProjects(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) Integer clientId,
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) @Size(max = 100) String city,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDateTo,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort
    ) {
        Pageable pageable = PageRequests.of(page, size, sort, ProjectService.DEFAULT_SORT, ProjectService.SORTABLE_FIELDS);
        return projectService.filterProjects(q, clientId, status, city, endDateFrom, endDateTo, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PROJECT_READ')")
    public ProjectResponseDTO getProject(@PathVariable Integer id) {
        return projectService.getProjectById(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('PROJECT_UPDATE')")
    public ProjectResponseDTO updateProject(
            @PathVariable Integer id,
            @Valid @RequestBody ProjectUpdateRequestDTO request
    ) {
        return projectService.updateProject(id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('PROJECT_UPDATE')")
    public ProjectResponseDTO updateProjectStatus(
            @PathVariable Integer id,
            @Valid @RequestBody ProjectStatusRequestDTO request
    ) {
        return projectService.updateStatus(id, request);
    }
}
