package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Status and deadline change (WF18). {@code endDate} is the project deadline and may be null.
 */
public record ProjectStatusRequestDTO(

        @NotBlank
        @Size(max = 30)
        String status,

        LocalDate endDate

) {}
