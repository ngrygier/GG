package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.gg.crm.enums.ProjectStatus;

import java.time.LocalDate;

/**
 * Update payload (WF13, WF10, WF17). The linked offer is not changed here.
 */
public record ProjectUpdateRequestDTO(

        @NotNull
        Integer clientId,

        @NotBlank
        @Size(max = 150)
        String projectName,

        String description,

        @NotNull
        ProjectStatus status,

        LocalDate startDate,

        LocalDate endDate,

        @NotBlank
        @Size(max = 100)
        String installationStreet,

        @NotBlank
        @Size(max = 10)
        String installationBuildingNumber,

        @Size(max = 10)
        String installationApartmentNumber,

        @NotBlank
        @Size(max = 10)
        String installationPostalCode,

        @NotBlank
        @Size(max = 100)
        String installationCity

) {}
