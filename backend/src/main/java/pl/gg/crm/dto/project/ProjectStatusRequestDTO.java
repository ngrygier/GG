package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Status and deadline change (WF18). {@code endDate} is the project deadline;
 * when it is null, the current deadline is kept.
 */
public record ProjectStatusRequestDTO(

        @NotBlank
        @Size(max = 30)
        String status,

        LocalDate endDate

) {}
