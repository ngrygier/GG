package pl.gg.crm.dto.project;

import java.time.LocalDate;

public record ProjectResponseDTO(
        Integer id,
        Integer clientId,
        Integer offerId,
        String projectName,
        String description,
        String status,
        LocalDate startDate,
        LocalDate endDate,
        String installationStreet,
        String installationBuildingNumber,
        String installationApartmentNumber,
        String installationPostalCode,
        String installationCity
) {}
