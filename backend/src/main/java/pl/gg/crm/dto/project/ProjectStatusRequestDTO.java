package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotNull;
import pl.gg.crm.enums.ProjectStatus;

import java.time.LocalDate;

/**
 * Status and deadline change (WF18). {@code endDate} is the project deadline;
 * when it is null, the current deadline is kept.
 */
public record ProjectStatusRequestDTO(

        @NotNull
        ProjectStatus status,

        LocalDate endDate

) {}
