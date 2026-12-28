package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.project.ProjectMessageAuthorDTO;
import pl.gg.crm.dto.project.ProjectMessageRequestDTO;
import pl.gg.crm.dto.project.ProjectMessageResponseDTO;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Project;
import pl.gg.crm.entity.ProjectMessage;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ProjectMessageRepository;
import pl.gg.crm.repository.ProjectRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Czat projektu (WF20). Czyta i pisze każdy, kto widzi projekt ({@code PROJECT_READ}).
 * TODO: po dodaniu przypisań pracowników (WF19) ograniczyć dostęp tak samo jak do projektu; załączniki; WebSocket (WI03).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProjectMessageService {

    /** Najnowsze pierwsze; {@code id} pochodzi z sekwencji, więc rośnie z każdą wiadomością. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "id");

    private final ProjectMessageRepository projectMessageRepository;
    private final ProjectRepository projectRepository;
    private final CurrentEmployeeResolver currentEmployeeResolver;

    @PreAuthorize("hasAuthority('PROJECT_READ')")
    public PageResponse<ProjectMessageResponseDTO> getMessages(Integer projectId, Pageable pageable) {
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project", projectId);
        }
        return PageResponse.from(projectMessageRepository.findByProject_Id(projectId, pageable),
                ProjectMessageService::toDTO);
    }

    /** Autor = pracownik zalogowanego użytkownika, data = teraz. */
    @PreAuthorize("hasAuthority('PROJECT_READ')")
    @Transactional
    public ProjectMessageResponseDTO sendMessage(Integer projectId, ProjectMessageRequestDTO dto) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

        ProjectMessage message = new ProjectMessage();
        message.setProject(project);
        message.setAuthor(currentEmployeeResolver.currentEmployee());
        message.setContent(dto.content().trim());
        // PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano.
        message.setCreatedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));

        return toDTO(projectMessageRepository.save(message));
    }

    private static ProjectMessageResponseDTO toDTO(ProjectMessage message) {
        Employee author = message.getAuthor();
        return new ProjectMessageResponseDTO(
                message.getId(),
                message.getContent(),
                message.getCreatedAt(),
                author == null ? null
                        : new ProjectMessageAuthorDTO(author.getId(), author.getFirstName(), author.getLastName())
        );
    }
}
