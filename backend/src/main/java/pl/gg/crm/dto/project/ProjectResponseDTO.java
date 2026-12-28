package pl.gg.crm.dto.project;

import pl.gg.crm.enums.ProjectStatus;

import java.time.LocalDate;

public record ProjectResponseDTO(
        Integer id,
        Integer clientId,
        Integer offerId,
        String projectName,
        String description,
        ProjectStatus status,
        LocalDate startDate,
        LocalDate endDate,
        String installationStreet,
        String installationBuildingNumber,
        String installationApartmentNumber,
        String installationPostalCode,
        String installationCity
) {}
